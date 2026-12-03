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
# Match the five chapter starts in index.html and the original 37.733 s loop.
ORDER = [('creator', 0), ('minis', 123), ('table', 450), ('spells', 645), ('light', 879)]
TOTAL_FRAMES = 1132
FADE = .5
FPS = 30


def plan():
    segments = json.loads((WORK / 'segments' / 'segments.json').read_text())
    clips = []
    for i, (name, start) in enumerate(ORDER):
        end = ORDER[i + 1][1] + round(FADE * FPS) if i + 1 < len(ORDER) else TOTAL_FRAMES
        frames = end - start
        parts = segments[name].get('parts', [segments[name]])
        # The table cuts from the DM to the player without keeping either page's load.
        part_frames = [96, frames - 96] if name == 'table' else [frames]
        clips.append(dict(name=name, start=start, frames=frames, parts=[
            dict(source, frames=count, speed=(source['to'] - source['from']) * FPS / count)
            for source, count in zip(parts, part_frames, strict=True)
        ]))
    starts = [c['start'] / FPS for c in clips]
    fire = starts[3] + 2.0
    shots = [
        (starts[0] + 1.5, 'landing-creator.webp', (0, 0, 1280, 720)),
        (starts[1] + 7.9, 'landing-minis.webp', (0, 0, 1280, 720)),
        (starts[2] + 1, 'landing-table.webp', (0, 0, 1280, 720)),
        (fire, 'landing-spells.webp', (0, 0, 1280, 720)),
        (TOTAL_FRAMES / FPS - 1.6, 'landing-lighting.webp', (0, 0, 1280, 720)),
        (fire, 'showcase-poster.webp', None),
    ]
    return dict(clips=clips, frames=TOTAL_FRAMES, fps=FPS, fade=FADE, shots=shots)


def ffmpeg_render(p, ffmpeg):
    inputs, filters = [], []
    n = 0
    for i, clip in enumerate(p['clips']):
        labels = []
        for part in clip['parts']:
            if part['file'].endswith('.ffconcat'):
                inputs += ['-safe', '0']
            inputs += ['-i', part['file']]
            label = f'[v{i}]' if len(clip['parts']) == 1 else f'[part{n}]'
            filters.append(
                f"[{n}:v]trim=start={part['from']:.3f}:end={part['to']:.3f},"
                f"setpts=(PTS-STARTPTS)/{part['speed']},fps={FPS},scale=1280:720,setsar=1,"
                f"format=yuv420p,tpad=stop_mode=clone:stop_duration=0.1,"
                f"trim=end_frame={part['frames']},settb=AVTB{label}"
            )
            labels.append(label)
            n += 1
        if len(labels) > 1:
            filters.append(f"{''.join(labels)}concat=n={len(labels)}:v=1:a=0[v{i}]")
    filters.append('[v0]split[creator][head0]')
    last = 'creator'
    for i, c in enumerate(p['clips'][1:], 1):
        out = f'x{i}'
        filters.append(f"[{last}][v{i}]xfade=transition=fade:duration={FADE}:offset={c['start']/FPS:.6f}[{out}]")
        last = out
    filters.append(f"[head0]trim=duration={FADE},setpts=PTS-STARTPTS[head]")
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
