// Sound and music, synthesised as they play and nothing recorded: short cues for cards, hits and
// buttons, and a slow tide-like pad underneath. Nothing is heard before the first click, as browsers
// ask; unlock() starts it then.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;

  function unlock() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(context.destination);
      startMusic();
    }
    if (context.state === 'suspended') context.resume();
  }

  /** One tone: a wave of `type` at `freq`, fading out over `dur` seconds, gliding by `slide` Hz. */
  function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const envelope = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.linearRampToValueAtTime(Math.max(30, freq + slide), start + dur);
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(envelope).connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  /** A burst of filtered noise: the thud of a hit. */
  function noise(dur, gain, cutoff) {
    const length = Math.floor(context.sampleRate * dur);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    source.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    envelope.gain.value = gain;
    source.connect(filter).connect(envelope).connect(master);
    source.start();
  }

  /** One long soft note of the pad. */
  function pad(freq, dur) {
    const now = context.currentTime;
    const osc = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    osc.detune.value = (Math.random() - 0.5) * 14;
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(0.034, now + 2);
    envelope.gain.setValueAtTime(0.034, now + dur - 2.5);
    envelope.gain.linearRampToValueAtTime(0, now + dur);
    osc.connect(filter).connect(envelope).connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.1);
  }

  /** Four chords, one every eight seconds, looping for as long as the page lives. */
  function startMusic() {
    const chords = [[146.83, 220.0, 293.66], [116.54, 174.61, 233.08], [174.61, 261.63, 349.23], [130.81, 196.0, 261.63]];
    let step = 0;
    const play = () => {
      for (const freq of chords[step % chords.length]) pad(freq, 8.6);
      step += 1;
      musicTimer = setTimeout(play, 8000);
    };
    play();
  }

  const cues = {
    click: () => tone(660, 0.06, { type: 'triangle', gain: 0.1 }),
    play: () => tone(520, 0.13, { type: 'triangle', gain: 0.16, slide: 240 }),
    hit: () => { noise(0.13, 0.32, 1700); tone(150, 0.17, { type: 'square', gain: 0.1, slide: -70 }); },
    block: () => tone(880, 0.09, { type: 'square', gain: 0.07, slide: -220 }),
    heal: () => { tone(523, 0.13, { gain: 0.1 }); tone(784, 0.22, { gain: 0.1, delay: 0.09 }); },
    draw: () => tone(380, 0.05, { type: 'triangle', gain: 0.05, slide: 220 }),
    endTurn: () => tone(300, 0.22, { type: 'sawtooth', gain: 0.05, slide: -130 }),
    win: () => [523, 659, 784, 1046].forEach((freq, index) => tone(freq, 0.32, { gain: 0.12, delay: index * 0.11 })),
    lose: () => [392, 330, 262, 196].forEach((freq, index) => tone(freq, 0.36, { type: 'triangle', gain: 0.12, delay: index * 0.16 })),
    relic: () => [880, 1174, 1568].forEach((freq, index) => tone(freq, 0.26, { gain: 0.08, delay: index * 0.08 })),
  };

  return {
    unlock,
    play: (name) => { if (context && !muted) cues[name]?.(); },
    toggleMute: () => {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
    get muted() { return muted; },
    stopMusic: () => clearTimeout(musicTimer),
  };
}
