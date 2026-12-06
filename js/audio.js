/**
 * AudioPlayer & Web Audio API sound synthesizer
 * Plays pre-generated ElevenLabs MP3 clips when available,
 * failing silently and falling back to Web Audio API synth sounds.
 */
window.AOF_AUDIO = (() => {
  let ctx = null;
  let enabled = true;
  let activeVerseAudio = null;
  const missingAudioUrls = new Set();

  const ensureContext = () => {
    if (!enabled) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (freq, duration, type = "sine", volume = 0.16, delay = 0, slideTo = null) => {
    const audio = ensureContext();
    if (!audio) return;

    const start = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    }

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  };

  const playTap = () => {
    playTone(520, 0.07, "triangle", 0.12, 0, 620);
  };

  const playCorrect = () => {
    playTone(523.25, 0.12, "triangle", 0.16, 0);
    playTone(659.25, 0.18, "triangle", 0.18, 0.08);
  };

  const playWrong = () => {
    playTone(240, 0.16, "sine", 0.14, 0, 180);
  };

  const playVictory = () => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.22, "triangle", 0.16, idx * 0.09);
    });
  };

  const playChomp = () => {
    playTone(420, 0.09, "sine", 0.16, 0, 780);
  };

  const playLevelUp = () => {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      playTone(freq, 0.16, "sine", 0.15, idx * 0.06);
    });
  };

  const playBonk = () => {
    playTone(190, 0.18, "sawtooth", 0.08, 0, 110);
  };

  const stopVerse = () => {
    if (activeVerseAudio) {
      try {
        activeVerseAudio.pause();
        activeVerseAudio.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      activeVerseAudio = null;
    }
  };

  const setEnabled = (val) => {
    enabled = Boolean(val);
    if (!enabled) {
      stopVerse();
    }
  };

  /**
   * Attempts to play an MP3 file silently; falls back to synth on missing/error.
   */
  const playMp3WithFallback = (url, fallbackFn, isVerse = false) => {
    if (!enabled) return;

    if (missingAudioUrls.has(url)) {
      if (fallbackFn) fallbackFn();
      return;
    }

    try {
      if (isVerse) {
        stopVerse();
      }
      const audio = new Audio(url);
      audio.preload = "auto";
      let handledFallback = false;

      const triggerFallback = () => {
        if (handledFallback) return;
        handledFallback = true;
        missingAudioUrls.add(url);
        if (isVerse && activeVerseAudio === audio) {
          activeVerseAudio = null;
        }
        if (fallbackFn) fallbackFn();
      };

      audio.addEventListener("error", triggerFallback, { once: true });
      if (isVerse) {
        activeVerseAudio = audio;
        audio.addEventListener("ended", () => {
          if (activeVerseAudio === audio) activeVerseAudio = null;
        }, { once: true });
      }

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(triggerFallback);
      }
    } catch {
      missingAudioUrls.add(url);
      if (fallbackFn) fallbackFn();
    }
  };

  const normalizeAudioWord = (word) =>
    String(word || "").toLowerCase().replace(/[^a-z]/g, "");

  const AudioPlayer = {
    playVerse(articleId) {
      const padded = String(articleId).padStart(2, "0");
      const url = `assets/audio/verses/aof_${padded}.mp3`;
      playMp3WithFallback(url, playTap, true);
    },

    playWord(word, fallbackFn = playTap) {
      const clean = normalizeAudioWord(word);
      if (!clean) {
        if (fallbackFn) fallbackFn();
        return;
      }
      const url = `assets/audio/words/${clean}.mp3`;
      playMp3WithFallback(url, fallbackFn, false);
    },

    stopVerse
  };

  return {
    setEnabled,
    playTap,
    playCorrect,
    playWrong,
    playVictory,
    playChomp,
    playLevelUp,
    playBonk,
    AudioPlayer,
    playVerse: AudioPlayer.playVerse,
    playWord: AudioPlayer.playWord,
    stopVerse
  };
})();
