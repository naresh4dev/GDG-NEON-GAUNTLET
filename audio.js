/**
 * AUDIO SYSTEM
 * Synthetic audio generation using Web Audio API
 * No external files required - pure procedural sound
 */
class AudioController {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3; // Master volume
        this.masterGain.connect(this.ctx.destination);
        this.enabled = false;
    }

    /**
     * Initialize audio context (requires user gesture)
     */
    init() {
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        this.enabled = true;
    }

    /**
     * Generate a simple oscillator sound
     */
    playSound(type, freqStart, freqEnd, duration, vol = 1.0) {
        if (!this.enabled) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = type; // 'sine', 'square', 'sawtooth', 'triangle'
        osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);

        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    /**
     * Jump Sound: Short, rising frequency (ascent)
     */
    playJump() {
        // rapid rise for snap
        this.playSound('square', 150, 400, 0.1, 0.5);
    }

    /**
     * Land Sound: Low thud
     */
    playLand() {
        this.playSound('sine', 200, 50, 0.1, 0.6);
    }

    /**
     * Event Trigger/Warning: High pitched alert
     */
    playWarning() {
        this.playSound('triangle', 800, 600, 0.3, 0.4);
    }

    /**
     * Disappear/Break Sound: Breaking glass effect
     */
    playBreak() {
        this.playSound('sawtooth', 300, 100, 0.2, 0.5);
    }

    /**
     * Checkpoint/Score: Pleasant chime
     */
    playScore() {
        this.playSound('sine', 600, 1200, 0.2, 0.4);
    }

    /**
     * Death: Retro explosion descent
     */
    playDeath() {
        this.playSound('sawtooth', 200, 50, 0.5, 0.8);
        this.playSound('square', 150, 30, 0.5, 0.8);
    }

    /**
     * Victory: Ascending major chord arp
     */
    playVictory() {
        const now = this.ctx.currentTime;
        [440, 554, 659, 880].forEach((freq, i) => {
            setTimeout(() => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 1.0);
                osc.connect(gain);
                gain.connect(this.masterGain);
                osc.start();
                osc.stop(this.ctx.currentTime + 1.0);
            }, i * 150);
        });
    }
}
