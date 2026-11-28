// Web Audio API Sound System
class SoundSystem {
  private ctx: AudioContext | null = null;
  public musicMuted: boolean = false;
  public fxMuted: boolean = false;
  private musicGain: GainNode | null = null;
  private musicInterval: number | null = null;
  private isPlayingMusic: boolean = false;

  private init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public toggleMusic() {
    this.musicMuted = !this.musicMuted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicMuted ? 0 : 0.22, this.ctx.currentTime, 0.1);
    }
    return this.musicMuted;
  }

  public toggleFx() {
    this.fxMuted = !this.fxMuted;
    return this.fxMuted;
  }

  public startMusic() {
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.init();
    if (!this.ctx) return;

    // Chaîne maître : gain global -> filtre passe-bas doux -> sortie (pour un son chaleureux et feutré)
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(this.musicMuted ? 0 : 0.22, this.ctx.currentTime);

    const masterFilter = this.ctx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.setValueAtTime(2600, this.ctx.currentTime);
    masterFilter.Q.setValueAtTime(0.5, this.ctx.currentTime);

    this.musicGain.connect(masterFilter);
    masterFilter.connect(this.ctx.destination);

    // Progression d'accords mélancolique et apaisante : Am - F - C - G (en La mineur)
    // Chaque accord = [basse, tierce, quinte, octave/couleur]
    const progression: number[][] = [
      [110.00, 261.63, 329.63, 440.00], // Am (A2, C4, E4, A4)
      [87.31, 261.63, 349.23, 440.00],  // F  (F2, C4, F4, A4)
      [130.81, 329.63, 392.00, 523.25], // C  (C3, E4, G4, C5)
      [98.00, 293.66, 392.00, 493.88],  // G  (G2, D4, G4, B4)
    ];

    // Mélodie pentatonique douce (La mineur pentatonique) au-dessus des accords
    const melody = [
      659.25, 587.33, 523.25, 587.33,
      523.25, 493.88, 440.00, 523.25,
      587.33, 523.25, 493.88, 440.00,
      392.00, 440.00, 493.88, 523.25,
    ];

    let bar = 0;   // mesure courante (un accord par mesure)
    let beat = 0;  // temps dans la mesure (0..7, doubles-croches)

    this.musicInterval = window.setInterval(() => {
      if (!this.ctx || this.musicMuted || !this.musicGain) return;

      const chord = progression[bar % progression.length];

      // --- Nouvel accord au premier temps de la mesure : nappe (pad) douce ---
      if (beat === 0) {
        // Basse ronde et profonde
        this.playPad(chord[0], 'sine', 3.4, 0.16);
        // Nappe d'accord (3 voix légèrement désaccordées pour la chaleur)
        this.playPad(chord[1], 'triangle', 3.2, 0.05);
        this.playPad(chord[2], 'triangle', 3.2, 0.05);
        this.playPad(chord[3], 'sine', 3.2, 0.04);
      }

      // --- Pulsation harmonique douce à la moitié de la mesure ---
      if (beat === 4) {
        this.playPad(chord[2], 'triangle', 1.6, 0.035);
      }

      // --- Mélodie : une note toutes les deux doubles-croches ---
      if (beat % 2 === 0) {
        const noteIndex = (bar * 4 + beat / 2) % melody.length;
        const freq = melody[noteIndex];
        this.playPluck(freq, 0.06);
      }

      // Avance temporelle
      beat++;
      if (beat >= 8) {
        beat = 0;
        bar++;
      }
    }, 360); // ~417 BPM en doubles-croches => tempo posé et relaxant
  }

  // Nappe (pad) douce avec attaque et relâchement progressifs (ADSR)
  private playPad(freq: number, type: OscillatorType, duration: number, vol: number) {
    try {
      this.init();
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 8, t); // léger chorus naturel

      // Enveloppe douce : attaque lente, sustain, relâchement long
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.4);
      gain.gain.setValueAtTime(vol, t + duration * 0.5);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + duration);
    } catch {
      // Ignorer les erreurs audio
    }
  }

  // Note de mélodie cristalline (pluck) avec une attaque nette et une queue douce
  private playPluck(freq: number, vol: number) {
    try {
      this.init();
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const t = this.ctx.currentTime;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 1.1);
    } catch {
      // Ignorer les erreurs audio
    }
  }

  public stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.isPlayingMusic = false;
  }

  // --- SOUND FX ---

  public playCut() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      // Bruit blanc filtré (Swish de lame)
      const bufferSize = this.ctx.sampleRate * 0.15;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.15);
      filter.Q.setValueAtTime(3, this.ctx.currentTime);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      noise.start();
    } catch {
      // ignore
    }
  }

  public playStar() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.50]; // Arpège magique
      notes.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + i * 0.06);

        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.3, this.ctx.currentTime + i * 0.06);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + i * 0.06 + 0.3);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(this.ctx.currentTime + i * 0.06);
        osc.stop(this.ctx.currentTime + i * 0.06 + 0.3);
      });
    } catch {
      // ignore
    }
  }

  public playBounce() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.2);

      gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.2);
    } catch {
      // ignore
    }
  }

  public playPortal() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, this.ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.3);
    } catch {
      // ignore
    }
  }

  public playDead() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.4);

      gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.4);
    } catch {
      // ignore
    }
  }

  public playWin() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      // Belle fanfare de victoire
      const notes = [
        { f: 523.25, d: 0.15, t: 0 },
        { f: 659.25, d: 0.15, t: 0.15 },
        { f: 783.99, d: 0.15, t: 0.3 },
        { f: 1046.50, d: 0.5, t: 0.45 },
      ];

      notes.forEach((n) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, this.ctx.currentTime + n.t);

        gain.gain.setValueAtTime(0, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.4, this.ctx.currentTime + n.t);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + n.t + n.d);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(this.ctx.currentTime + n.t);
        osc.stop(this.ctx.currentTime + n.t + n.d);
      });
    } catch {
      // ignore
    }
  }

  public playClick() {
    if (this.fxMuted) return;
    try {
      this.init();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);

      gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.05);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start();
      osc.stop(this.ctx.currentTime + 0.05);
    } catch {
      // ignore
    }
  }
}

export const sounds = new SoundSystem();
