const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const flush = () => new Promise(r => setTimeout(r, 0));

// Contexto de audio falso: registra las fuentes en bucle y los nodos del sintetizado.
function fakeAudio() {
  const made = { sources: [], oscillators: 0, decoded: 0 };
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    setTargetAtTime() {},
    exponentialRampToValueAtTime() {},
    linearRampToValueAtTime() {},
  });
  const node = extra => ({ connect: n => n || node(), disconnect() {}, ...extra });
  class AC {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.sampleRate = 44100;
      this.destination = node();
    }
    resume() {
      return Promise.resolve();
    }
    createGain() {
      return node({ gain: param() });
    }
    createBuffer(ch, len) {
      return { getChannelData: () => new Float32Array(len), duration: len / 44100 };
    }
    createBufferSource() {
      const src = node({
        buffer: null,
        loop: false,
        playbackRate: param(),
        start: (...a) => (src.started = a),
        stop() {},
      });
      made.sources.push(src);
      return src;
    }
    createBiquadFilter() {
      return node({ frequency: param(), Q: param(), type: '' });
    }
    createOscillator() {
      made.oscillators++;
      return node({ frequency: param(), type: '', start() {}, stop() {} });
    }
    decodeAudioData(bytes, ok) {
      made.decoded++;
      ok({ duration: 45.5, bytes });
    }
  }
  return { AC, made };
}

function loadSound({ fetchOk = true } = {}) {
  const { AC, made } = fakeAudio();
  const requested = [];
  const listeners = {};
  const g = {
    console,
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    Math,
    Promise,
    Error,
    Set,
    Map,
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      hidden: false,
      readyState: 'complete',
      addEventListener: (ev, fn) => (listeners[ev] = fn),
      querySelectorAll: () => [],
    },
    UIIcons: { html: () => '', element: () => ({}) },
    fetch: url => {
      requested.push(url);
      return fetchOk
        ? Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) })
        : Promise.reject(Error('offline'));
    },
  };
  g.window = g;
  g.window.AudioContext = AC;
  vm.createContext(g);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'sound.js'), 'utf8') + '\nthis.Sound = Sound;', g);
  return { Sound: g.Sound, made, requested };
}

test('el ambiente del mapa suena con su grabación en bucle, sin el borde del MP3', async () => {
  const { Sound, made, requested } = loadSound();
  Sound.ambient('tavern');
  await flush();
  await flush();
  assert.deepEqual(requested, ['./sounds/ambient/tavern.mp3']);
  const loop = made.sources.find(s => s.loop);
  assert.ok(loop, 'una fuente en bucle');
  assert.equal(loop.loopStart, 0.25);
  assert.equal(loop.loopEnd, 45.25);
  assert.deepEqual([...loop.started], [0, 0.25]);
  assert.equal(Sound.playing(), 'tavern');
});

test('sin red, suena el ambiente sintetizado de siempre', async () => {
  const { Sound, made } = loadSound({ fetchOk: false });
  Sound.ambient('rain');
  await flush();
  await flush();
  assert.equal(
    made.sources.some(s => s.loop && s.loopEnd === 45.25),
    false,
  );
  assert.equal(Sound.playing(), 'rain');
});

test('cada ambiente elegible tiene su grabación y su crédito', () => {
  const ids = ['tavern', 'cave', 'dungeon', 'forest', 'rain', 'sea', 'fire', 'wind'];
  const credits = fs.readFileSync(path.join(ROOT, 'sounds/ambient/CREDITS.md'), 'utf8');
  for (const id of ids) {
    const file = path.join(ROOT, 'sounds/ambient', id + '.mp3');
    assert.ok(fs.existsSync(file), id);
    assert.ok(fs.statSync(file).size < 450 * 1024, id + ' liviano');
    assert.match(credits, new RegExp('`' + id + '\\.mp3`'));
  }
  assert.match(credits, /CC0/);
});
