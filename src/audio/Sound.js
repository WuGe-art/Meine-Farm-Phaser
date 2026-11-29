/* ══════════════════════════════════════
   Sound — Töne und Musik

   Alle Klänge werden im Browser erzeugt (Web Audio), es gibt keine
   Tondateien. Das klappt auf Laptop und iPad gleich.

   Browser erlauben Ton erst nach der ersten Berührung. Deshalb startet der
   Ton beim ersten Klick von selbst (Sound.unlock).

   Einstellungen merkt sich der Browser:
     meineFarm_sound = 'off'  → Töne aus (Standard: an)
     meineFarm_music = 'on'   → Musik an (Standard: aus)
   ══════════════════════════════════════ */

export const Sound = (() => {
  const hasWindow = typeof window !== 'undefined';
  const store = {
    get(key, fallback) {
      try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch (e) { /* ignore */ }
    },
  };

  let ctx = null;
  let master = null;
  let musicGain = null;
  let enabled = store.get('meineFarm_sound', 'on') !== 'off';
  let musicOn = store.get('meineFarm_music', 'off') === 'on';
  let musicTimer = null;
  let nextBarTime = 0;
  let bar = 0;
  const lastPlayed = {};

  // Audio starten bzw. aufwecken. Rückgabe: der AudioContext oder null.
  function audio() {
    if (!hasWindow) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        musicGain = ctx.createGain();
        musicGain.gain.value = 0.16;
        musicGain.connect(master);
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // Ein Ton: Frequenz freq (gleitet auf „to"), Wellenform, Dauer, Lautstärke
  function tone({ freq, to, type = 'sine', dur = 0.12, vol = 0.2, delay = 0, attack = 0.006, out }) {
    const ac = audio();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(out || master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  // Rauschen durch einen Filter: für Rascheln, Klopfen, Donner
  function noise({ dur = 0.1, vol = 0.2, freq = 1000, to, delay = 0, q = 1 }) {
    const ac = audio();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, frames, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t0);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  const SOUNDS = {
    click:   () => tone({ freq: 620, to: 880, type: 'triangle', dur: 0.06, vol: 0.12 }),
    coin:    () => { tone({ freq: 988, type: 'square', dur: 0.07, vol: 0.07 }); tone({ freq: 1319, type: 'square', dur: 0.18, vol: 0.07, delay: 0.07 }); },
    spend:   () => tone({ freq: 392, to: 262, type: 'triangle', dur: 0.14, vol: 0.13 }),
    error:   () => { tone({ freq: 233, type: 'sawtooth', dur: 0.11, vol: 0.07 }); tone({ freq: 185, type: 'sawtooth', dur: 0.2, vol: 0.07, delay: 0.1 }); },
    build:   () => { noise({ dur: 0.1, vol: 0.3, freq: 500 }); tone({ freq: 150, to: 80, dur: 0.2, vol: 0.3 }); },
    levelup: () => [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: i === 3 ? 0.45 : 0.14, vol: 0.17, delay: i * 0.12 })),
    born:    () => { tone({ freq: 784, dur: 0.1, vol: 0.13 }); tone({ freq: 1047, dur: 0.1, vol: 0.13, delay: 0.1 }); tone({ freq: 1319, dur: 0.22, vol: 0.13, delay: 0.2 }); },
    morning: () => [392, 494, 587, 784].forEach((f, i) => tone({ freq: f, dur: 0.32, vol: 0.1, delay: i * 0.14, attack: 0.02 })),
    night:   () => [587, 494, 392].forEach((f, i) => tone({ freq: f, dur: 0.4, vol: 0.07, delay: i * 0.18, attack: 0.03 })),
    feed:    () => { noise({ dur: 0.07, vol: 0.14, freq: 2400 }); noise({ dur: 0.07, vol: 0.12, freq: 2000, delay: 0.09 }); noise({ dur: 0.09, vol: 0.1, freq: 1600, delay: 0.18 }); },
    save:    () => { tone({ freq: 659, dur: 0.08, vol: 0.1 }); tone({ freq: 880, dur: 0.16, vol: 0.1, delay: 0.08 }); },
    love:    () => { tone({ freq: 523, to: 784, dur: 0.18, vol: 0.1 }); tone({ freq: 659, to: 988, dur: 0.2, vol: 0.1, delay: 0.14 }); },
    thunder: () => { noise({ dur: 1.6, vol: 0.5, freq: 320, to: 60, q: 0.5 }); },
  };

  /* ─── Musik: ruhige, zufällige Melodie über vier Akkorden ─── */
  const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];          // C-Dur-Pentatonik
  const CHORDS = [[131, 196], [110, 165], [87, 131], [98, 147]];   // C, Am, F, G (Bass + Quinte)
  const BEAT = 0.42;                                               // Sekunden je Achtel

  function scheduleBar() {
    const ac = audio();
    if (!ac || !musicOn || !enabled) return;
    if (nextBarTime < ac.currentTime) nextBarTime = ac.currentTime + 0.1;
    const chord = CHORDS[bar % CHORDS.length];
    const delay = nextBarTime - ac.currentTime;
    chord.forEach(f => tone({ freq: f, type: 'sine', dur: BEAT * 7.5, vol: 0.5, delay, attack: 0.3, out: musicGain }));
    let step = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < 8; i++) {
      if (Math.random() < 0.4) continue;                           // Pause
      step = Math.max(0, Math.min(SCALE.length - 1, step + Math.floor(Math.random() * 3) - 1));
      tone({ freq: SCALE[step], type: 'triangle', dur: BEAT * 1.7, vol: 0.55, delay: delay + i * BEAT, attack: 0.03, out: musicGain });
    }
    bar++;
    nextBarTime += BEAT * 8;
  }

  function startMusic() {
    if (!hasWindow || musicTimer) return;
    scheduleBar();
    musicTimer = window.setInterval(() => {
      const ac = audio();
      if (ac && nextBarTime - ac.currentTime < 1.0) scheduleBar();
    }, 400);
  }

  function stopMusic() {
    if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    nextBarTime = 0;
  }

  return {
    // Kurzen Ton spielen. Derselbe Ton höchstens alle 70 ms (z. B. viele Geburten auf einmal).
    play(name) {
      if (!enabled || !SOUNDS[name]) return;
      const now = Date.now();
      if (lastPlayed[name] && now - lastPlayed[name] < 70) return;
      lastPlayed[name] = now;
      try { SOUNDS[name](); } catch (e) { /* Ton ist nie wichtig genug, um das Spiel zu stören */ }
    },

    // Beim ersten Klick aufrufen: weckt den Ton und startet ggf. die Musik
    unlock() {
      if (!enabled) return;
      audio();
      if (musicOn) startMusic();
    },

    isEnabled: () => enabled,
    isMusicOn: () => musicOn,

    setEnabled(value) {
      enabled = !!value;
      store.set('meineFarm_sound', enabled ? 'on' : 'off');
      if (!enabled) stopMusic();
      else { audio(); if (musicOn) startMusic(); }
    },

    setMusic(value) {
      musicOn = !!value;
      store.set('meineFarm_music', musicOn ? 'on' : 'off');
      if (musicOn && enabled) startMusic(); else stopMusic();
    },
  };
})();
