// The microphone's samples, for measuring how a line was said (sound.mjs): 16,000 a second, a tenth of a second at a time.
// Each one is the average of the ones it stands for. Nothing is kept here.
class Ear extends AudioWorkletProcessor {
  constructor() { super(); this.out = new Float32Array(1600); this.n = 0; this.sum = 0; this.of = 0; this.t = 0; this.step = 16000 / sampleRate; }
  process(inputs) {
    const x = inputs[0]?.[0]; if (!x) return true;
    for (let i = 0; i < x.length; i++) {
      this.sum += x[i]; this.of += 1; this.t += this.step;
      if (this.t >= 1) { this.t -= 1; this.out[this.n++] = this.sum / this.of; this.sum = this.of = 0; if (this.n === 1600) { this.port.postMessage(this.out.slice()); this.n = 0; } }
    }
    return true;
  }
}
registerProcessor('y3k-ear', Ear);
