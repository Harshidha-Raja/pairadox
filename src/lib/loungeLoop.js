// Original 16-bar loop. Each row is a bass note, keyboard voicing and
// an optional melody of [beat, MIDI note] pairs. Rests leave room for the UI.
const bars = [
  [41, [57, 60, 64, 67], [[0.5, 72], [1.25, 76], [2, 79]]],
  [40, [55, 59, 62, 67], [[1, 76], [1.75, 74], [2.5, 71]]],
  [38, [53, 57, 60, 64], [[0.5, 69], [2, 72], [2.75, 76]]],
  [43, [53, 57, 60, 62], [[1, 74]]],
  [36, [52, 55, 59, 62], [[0, 67], [0.75, 72], [1.5, 76], [3, 74]]],
  [45, [55, 60, 64, 67], [[0.5, 72], [2, 69]]],
  [38, [53, 57, 60, 64], [[1.5, 65], [2.25, 69], [3, 72]]],
  [43, [53, 57, 59, 62], []],
  [41, [57, 60, 64, 67], [[0.5, 72], [1.25, 76], [2, 79], [3, 81]]],
  [40, [55, 59, 62, 67], [[0.5, 79], [1.75, 76], [2.5, 74]]],
  [38, [53, 57, 60, 64], [[1, 72], [1.5, 69], [2.75, 65]]],
  [43, [53, 57, 60, 62], [[1, 67], [1.75, 69], [2.5, 74]]],
  [36, [52, 55, 59, 62], [[0, 76], [1.5, 74], [2, 72]]],
  [45, [55, 60, 64, 67], []],
  [38, [53, 57, 60, 64], [[0.5, 69], [1.25, 72], [2, 76], [2.75, 74]]],
  [43, [53, 57, 59, 62], [[0.5, 71], [1.5, 67]]],
]

// Render only on demand, then loop a single buffer. No network or JS timers
// are needed to keep the beat during navigation or a slow page render.
export async function renderLoungeLoop() {
  const beat = 60 / 88
  const rate = 22050
  const mix = new OfflineAudioContext(1, Math.round(bars.length * 4 * beat * rate), rate)
  const keys = mix.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.22, 0.08, 0.025]))

  function note(midi, start, length, volume, wave = keys) {
    const oscillator = mix.createOscillator()
    if (wave) oscillator.setPeriodicWave(wave)
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12)
    const envelope = mix.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(volume, start + 0.015)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + length)
    oscillator.connect(envelope).connect(mix.destination)
    oscillator.start(start)
    oscillator.stop(start + length)
  }

  bars.forEach(([root, chord, melody], bar) => {
    const at = offset => (bar * 4 + offset) * beat
    note(root, at(0), 1.8, 0.07, null)
    note(root + 7, at(2.5), 0.88, 0.038, null)
    chord.forEach((pitch, i) => {
      note(pitch, at(0) + i * 0.022, 2.2, 0.026)
      if (bar % 4 !== 3) note(pitch, at(2.75) + i * 0.012, 0.7, 0.014)
    })
    for (const [offset, pitch] of melody) {
      note(pitch, at(offset), 1.16, 0.038)
      note(pitch, at(offset + 0.75), 0.6, 0.007, null)
    }
  })
  return mix.startRendering()
}
