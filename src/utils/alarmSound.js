// A simple two-tone siren made with the browser's Web Audio API (no sound files needed).
// Browsers only allow sound after the user has clicked something, so primeAudio() is
// called when the person turns the sound switch on.
let ctx = null
let osc = null
let gain = null
let timer = null

export function primeAudio() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return false
    ctx = ctx ?? new AudioCtx()
    if (ctx.state === 'suspended') ctx.resume()
    return true
  } catch {
    return false
  }
}

// A short confirmation beep, so you can hear that sound works the moment you turn it on
export function beep() {
  if (!primeAudio() || !ctx) return
  try {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = 880
    g.gain.value = 0.12
    o.connect(g)
    g.connect(ctx.destination)
    o.start()
    o.stop(ctx.currentTime + 0.25)
  } catch {
    // ignore
  }
}

export function startSiren() {
  // After a page refresh the sound switch can still be "on" while the browser has not yet
  // allowed audio. Try to start it now; if the browser refuses, the first click will fix it.
  if (!ctx) primeAudio()
  if (!ctx || osc) return
  if (ctx.state === 'suspended') ctx.resume()
  try {
    osc = ctx.createOscillator()
    gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 620
    gain.gain.value = 0.15 // clearly audible, but not painful in a lecture room
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    let high = false
    timer = setInterval(() => {
      high = !high
      osc?.frequency.setValueAtTime(high ? 900 : 620, ctx.currentTime)
    }, 350)
  } catch {
    stopSiren()
  }
}

export function stopSiren() {
  clearInterval(timer)
  timer = null
  try {
    osc?.stop()
  } catch {
    // already stopped
  }
  osc?.disconnect()
  gain?.disconnect()
  osc = null
  gain = null
}
