/**
 * AudioPlayer & Web Audio API sound synthesizer
 * Plays pre-generated ElevenLabs MP3 clips when available,
 * falling back to Web Audio API synth sounds on error.
 */
window.AOF_AUDIO = (() => {
  let ctx = null;
  let enabled = true;
  let activeVerseAudio = null;
  let activeVerseStateCb = null;
  let activePhraseToken = 0;
  let activePhraseAudio = null;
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

  // Resume AudioContext on every pointer/click gesture for strict browser autoplay policies
  if (typeof document !== "undefined") {
    const unlockAudio = () => {
      if (enabled) ensureContext();
    };
    document.addEventListener("pointerdown", unlockAudio, { passive: true });
    document.addEventListener("click", unlockAudio, { passive: true });
  }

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
    if (activeVerseStateCb) {
      const cb = activeVerseStateCb;
      activeVerseStateCb = null;
      cb(false);
    }
  };

  const stopPhrase = () => {
    activePhraseToken += 1;
    if (activePhraseAudio) {
      try {
        activePhraseAudio.pause();
        activePhraseAudio.currentTime = 0;
      } catch {
        // Ignore cleanup errors
      }
      activePhraseAudio = null;
    }
  };

  const setEnabled = (val) => {
    enabled = Boolean(val);
    if (!enabled) {
      stopVerse();
      stopPhrase();
    } else {
      ensureContext();
    }
  };

  const playMp3WithFallback = (url, fallbackFn, isVerse = false, onStateChange = null) => {
    if (!enabled) return;

    if (missingAudioUrls.has(url)) {
      if (isVerse && onStateChange) onStateChange(false);
      if (fallbackFn) fallbackFn();
      return;
    }

    try {
      if (isVerse) {
        stopVerse();
        activeVerseStateCb = onStateChange;
        if (onStateChange) onStateChange(true);
      }

      const audio = new Audio(url);
      audio.preload = "auto";
      let handledFallback = false;

      const triggerFallback = (reason) => {
        if (handledFallback) return;
        handledFallback = true;
        if (reason) {
          console.warn(`[AOF AudioPlayer] Playback failed for ${url}:`, reason);
        }
        missingAudioUrls.add(url);
        if (isVerse && activeVerseAudio === audio) {
          stopVerse();
        }
        if (fallbackFn) fallbackFn();
      };

      audio.addEventListener(
        "error",
        () => triggerFallback("Media error or file not found"),
        { once: true }
      );

      if (isVerse) {
        activeVerseAudio = audio;
        audio.addEventListener(
          "ended",
          () => {
            if (activeVerseAudio === audio) {
              stopVerse();
            }
          },
          { once: true }
        );
      }

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch((err) => {
          triggerFallback(err && err.message ? err.message : err);
        });
      }
    } catch (err) {
      console.warn(`[AOF AudioPlayer] Exception playing ${url}:`, err);
      missingAudioUrls.add(url);
      if (isVerse) stopVerse();
      if (fallbackFn) fallbackFn();
    }
  };

  const normalizeAudioWord = (word) =>
    String(word || "").toLowerCase().replace(/[^a-z]/g, "");

  const AudioPlayer = {
    playVerse(articleId, onStateChange = null) {
      const padded = String(articleId).padStart(2, "0");
      const url = `assets/audio/verses/aof_${padded}.mp3`;
      playMp3WithFallback(url, playTap, true, onStateChange);
    },

    isVersePlaying() {
      return Boolean(activeVerseAudio && !activeVerseAudio.paused);
    },

    playWord(word, fallbackFn = playTap) {
      const clean = normalizeAudioWord(word);
      if (!clean) {
        if (fallbackFn) fallbackFn();
        return;
      }
      const url = `assets/audio/words/${clean}.mp3`;
      playMp3WithFallback(url, fallbackFn, false, null);
    },

    playPhrase(phraseText) {
      if (!enabled) return;
      stopPhrase();
      const token = activePhraseToken;
      const words = String(phraseText || "")
        .replace(/—/g, " ")
        .split(/\s+/)
        .map(normalizeAudioWord)
        .filter(Boolean);

      if (words.length === 0) {
        playTap();
        return;
      }

      let idx = 0;
      const playNext = () => {
        if (!enabled || token !== activePhraseToken || idx >= words.length) {
          if (token === activePhraseToken) activePhraseAudio = null;
          return;
        }

        const word = words[idx++];
        const url = `assets/audio/words/${word}.mp3`;

        if (missingAudioUrls.has(url)) {
          playTap();
          setTimeout(playNext, 110);
          return;
        }

        let advanced = false;
        const advanceOnce = () => {
          if (advanced) return;
          advanced = true;
          playNext();
        };

        try {
          const audio = new Audio(url);
          audio.preload = "auto";
          activePhraseAudio = audio;

          audio.addEventListener("timeupdate", () => {
            if (token !== activePhraseToken) return;
            if (audio.duration && isFinite(audio.duration) && audio.currentTime >= audio.duration - 0.11) {
              advanceOnce();
            }
          });

          audio.addEventListener("ended", () => {
            if (token === activePhraseToken) advanceOnce();
          }, { once: true });

          audio.addEventListener("error", () => {
            console.warn(`[AOF AudioPlayer] Phrase word failed for ${url}`);
            missingAudioUrls.add(url);
            if (token === activePhraseToken) advanceOnce();
          }, { once: true });

          const playPromise = audio.play();
          if (playPromise && typeof playPromise.catch === "function") {
            playPromise.catch((err) => {
              console.warn(`[AOF AudioPlayer] Phrase play() rejected for ${url}:`, err && err.message ? err.message : err);
              missingAudioUrls.add(url);
              if (token === activePhraseToken) advanceOnce();
            });
          }
        } catch (err) {
          console.warn(`[AOF AudioPlayer] Phrase exception for ${url}:`, err);
          missingAudioUrls.add(url);
          advanceOnce();
        }
      };

      playNext();
    },

    stopPhrase,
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
    playPhrase: AudioPlayer.playPhrase,
    stopPhrase,
    stopVerse
  };
})();
