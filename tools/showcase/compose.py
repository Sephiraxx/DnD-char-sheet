# Trim and cross-fade real browser recordings. No text or artwork is added to media.
# Usage: python tools/showcase/compose.py
# Requires ffmpeg + Pillow.
import argparse
import json
import math
import os
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[2]
WORK = ROOT / '.tmp-test' / 'showcase'
ASSETS = ROOT / 'assets'
ORDER = [('creator', 1.0), ('minis', 1.35), ('table', .9), ('spells', .85), ('light', 1.4)]
FADE = .5
FPS = 30


def plan():
    segments = json.loads((WORK / 'segments' / 'segments.json').read_text())
    clips, start = [], 0
    for name, speed in ORDER:
        source = segments[name]
        frames = round((source['to'] - source['from']) / speed * FPS)
        clips.append(dict(name=name, speed=speed, start=start, frames=frames, **source))
        start += frames - round(FADE * FPS)
    total_frames = start + round(FADE * FPS)
    starts = [c['start'] / FPS for c in clips]
    fire = starts[3] + 2.0
    shots = [
        (starts[0] + 1.5, 'landing-creator.webp', (0, 0, 1280, 720)),
        (starts[1] + 7.9, 'landing-minis.webp', (0, 0, 1280, 720)),
        (starts[2] + 1, 'landing-table.webp', (0, 0, 1280, 720)),
        (fire, 'landing-spells.webp', (0, 0, 1280, 720)),
        (total_frames / FPS - 1.6, 'landing-lighting.webp', (0, 0, 1280, 720)),
        (fire, 'showcase-poster.webp', None),
    ]
    return dict(clips=clips, frames=total_frames, fps=FPS, fade=FADE, shots=shots)


def ffmpeg_render(p, ffmpeg):
    inputs, filters = [], []
    for i, c in enumerate(p['clips']):
        if c['file'].endswith('.ffconcat'):
            inputs += ['-safe', '0']
        inputs += ['-i', c['file']]
        filters.append(f"[{i}:v]trim=start={c['from']:.3f}:end={c['to']:.3f},setpts=(PTS-STARTPTS)/{c['speed']},fps={FPS},scale=1280:720,format=yuv420p,settb=AVTB[v{i}]")
    last = 'v0'
    for i, c in enumerate(p['clips'][1:], 1):
        out = f'x{i}'
        filters.append(f"[{last}][v{i}]xfade=transition=fade:duration={FADE}:offset={c['start']/FPS:.6f}[{out}]")
        last = out
    first = p['clips'][0]
    filters.append(f"[0:v]trim=start={first['from']:.3f}:duration={FADE},setpts=PTS-STARTPTS,fps={FPS},format=yuv420p,settb=AVTB[head]")
    filters.append(f"[{last}][head]xfade=transition=fade:duration={FADE}:offset={p['frames']/FPS-FADE:.6f}[loop]")
    master = WORK / 'master.mp4'
    subprocess.run([ffmpeg, '-y', '-loglevel', 'error', *inputs, '-filter_complex', ';'.join(filters), '-map', '[loop]', '-an', '-frames:v', str(p['frames']), '-c:v', 'libx264', '-crf', '14', '-preset', 'medium', str(master)], check=True)
    for name, args in [
        ('showcase.webm', ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '43', '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1']),
        ('showcase.mp4', ['-c:v', 'libx264', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart']),
    ]:
        subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-i', str(master), '-an', *args, '-pix_fmt', 'yuv420p', str(ASSETS / name)], check=True)
    return master


def evidence(p, master, ffmpeg):
    from PIL import Image, ImageDraw, ImageFont
    times = [i * 1.5 for i in range(math.ceil(p['frames'] / FPS / 1.5))]
    def frame(at):
        n = min(p['frames'] - 1, round(at * FPS))
        target = WORK / f'frame-{n:04}.png'
        subprocess.run([ffmpeg, '-y', '-loglevel', 'error', '-ss', str(n/FPS), '-i', str(master), '-frames:v', '1', str(target)], check=True)
        return Image.open(target).convert('RGB')
    for at, name, crop in p['shots']:
        im = frame(at)
        if crop:
            im = im.crop(crop).resize((640, 360), Image.Resampling.LANCZOS)
        im.save(ASSETS / name, quality=80 if crop else 74)
    # Labels belong only to this review sheet, never the video or feature images.
    thumbs = [(f'{t:.1f} s', frame(t)) for t in times]
    thumbs += [(name, Image.open(ASSETS / name).convert('RGB')) for _, name, _ in p['shots']]
    w, h, label = 384, 240, 28
    sheet = Image.new('RGB', (w*4, math.ceil(len(thumbs)/4)*(h+label)), '#14272e')
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16) if os.name == 'nt' else ImageFont.load_default(size=16)
    for i, (title, im) in enumerate(thumbs):
        x, y = i%4*w, i//4*(h+label)
        im.thumbnail((w,h), Image.Resampling.LANCZOS)
        sheet.paste(im, (x+(w-im.width)//2,y))
        draw.text((x+8,y+h+4), title, fill='white', font=font)
    sheet.save(WORK / 'contact.png')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--ffmpeg', default='ffmpeg')
    parser.add_argument('--evidence-only', action='store_true')
    args = parser.parse_args()
    p = plan()
    (WORK / 'plan.json').write_text(json.dumps(p, indent=2), encoding='utf-8', newline='\n')
    if not args.evidence_only:
        ffmpeg_render(p, args.ffmpeg)
    evidence(p, ASSETS / 'showcase.webm', args.ffmpeg)
    sizes = {f.name: f.stat().st_size for f in ASSETS.glob('showcase.*')}
    sizes.update({name: (ASSETS/name).stat().st_size for _, name, _ in p['shots']})
    if any(sizes[n] >= 2_000_000 for n in ('showcase.webm', 'showcase.mp4')):
        raise RuntimeError(f'Video size budget exceeded: {sizes}')
    report = dict(duration=p['frames']/FPS, chapters=[round(c['start']/FPS,1) for c in p['clips']], sizes=sizes)
    (WORK / 'report.json').write_text(json.dumps(report, indent=2), encoding='utf-8', newline='\n')
    print(json.dumps(report, indent=2))


if __name__ == '__main__':
    main()
