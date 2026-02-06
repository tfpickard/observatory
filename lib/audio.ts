export class AudioSynthesizer {
  context: AudioContext | null = null;
  masterGain: GainNode | null = null;

  init() {
    if (this.context) return;
    this.context = new AudioContext();
    this.masterGain = this.context.createGain();
    this.masterGain.gain.value = 0.3;
    this.masterGain.connect(this.context.destination);
  }

  playNote(
    frequency: number,
    duration: number,
    waveform: OscillatorType = "sine",
    volume: number = 0.3
  ) {
    if (!this.context || !this.masterGain) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = waveform;
    osc.frequency.value = frequency;
    osc.connect(gain);
    gain.connect(this.masterGain);
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      this.context.currentTime + duration
    );
    osc.start();
    osc.stop(this.context.currentTime + duration);
  }

  dispose() {
    if (this.context) {
      this.context.close();
      this.context = null;
      this.masterGain = null;
    }
  }
}
