/**
 * Main Application Controller for Articles of Faith Quest
 */
(() => {
  const ARTICLES = window.AOF_DATA;
  const STORAGE = window.AOF_STORAGE;
  const AUDIO = window.AOF_AUDIO;
  const LESSONS = window.AOF_LESSONS;
  const FISHGAME = window.AOF_FISHGAME;

  let state = STORAGE.load();
  let currentFilter = "all";
  let activeArticleId = 1;
  let activeTier = 1;

  // DOM Elements
  const btnHome = document.getElementById("btn-home");
  const hudSubtitle = document.getElementById("hud-subtitle");
  const statStreak = document.getElementById("stat-streak");
  const statStars = document.getElementById("stat-stars");
  const statNextToken = document.getElementById("stat-next-token");
  const statTokens = document.getElementById("stat-tokens");
  const btnSound = document.getElementById("btn-sound");
  const soundIcon = document.getElementById("sound-icon");

  const viewMap = document.getElementById("view-map");
  const viewLesson = document.getElementById("view-lesson");
  const viewFishgame = document.getElementById("view-fishgame");

  const mapMasteryCount = document.getElementById("map-mastery-count");
  const mapProgressBar = document.getElementById("map-progress-bar");
  const mapProgressFill = document.getElementById("map-progress-fill");
  const articlesGrid = document.getElementById("articles-grid");
  const btnPlayFish = document.getElementById("btn-play-fish");
  const arcadeBestScore = document.getElementById("arcade-best-score");

  const lessonBg = document.getElementById("lesson-bg");
  const lessonBgImg = document.getElementById("lesson-bg-img");
  const lessonProgressFill = document.getElementById("lesson-progress-fill");
  const tierTabs = document.getElementById("tier-tabs");
  const lessonArticleNum = document.getElementById("lesson-article-num");
  const lessonTierLabel = document.getElementById("lesson-tier-label");
  const lessonInstruction = document.getElementById("lesson-instruction");
  const lessonStage = document.getElementById("lesson-stage");
  const lessonFeedback = document.getElementById("lesson-feedback");
  const btnLessonPrimary = document.getElementById("btn-lesson-primary");
  const btnLessonSecondary = document.getElementById("btn-lesson-secondary");
  const btnListenVerse = document.getElementById("btn-listen-verse");
  const btnPeekReference = document.getElementById("btn-peek-reference");

  const modalReference = document.getElementById("modal-reference");
  const refModalTitle = document.getElementById("ref-modal-title");
  const refModalText = document.getElementById("ref-modal-text");
  const btnCloseRef = document.getElementById("btn-close-ref");
  const btnCloseRef2 = document.getElementById("btn-close-ref-2");

  const confettiCanvas = document.getElementById("confetti-canvas");

  // =========================================================
  // Confetti Celebration
  // =========================================================
  const launchConfetti = () => {
    const ctx = confettiCanvas.getContext("2d");
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;

    const colors = ["#22c55e", "#38bdf8", "#facc15", "#f472b6", "#a78bfa", "#fb923c"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * confettiCanvas.width,
      y: -20 - Math.random() * 140,
      w: 8 + Math.random() * 7,
      h: 6 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 240,
      vy: 180 + Math.random() * 260,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let last = performance.now();
    let elapsed = 0;

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;

      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      pieces.forEach((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        p.rot += p.vRot * dt;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (elapsed < 2.2) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
      }
    };
    requestAnimationFrame(frame);
  };

  // =========================================================
  // HUD & View Navigation
  // =========================================================
  const updateHud = () => {
    state = STORAGE.load();
    AUDIO.setEnabled(state.soundEnabled);
    soundIcon.textContent = state.soundEnabled ? "🔊" : "🔇";

    statStreak.textContent = String(state.streakCount || 0);
    statStars.textContent = String(state.stars || 0);
    statNextToken.textContent = `(${(state.stars || 0) % 3}/3)`;
    statTokens.textContent = String(state.tokens || 0);

    const masteredCount = STORAGE.getMasteredTierCount(state);
    mapMasteryCount.textContent = `${masteredCount} / 39 Tiers Mastered`;
    mapProgressBar.setAttribute("aria-valuenow", String(masteredCount));
    mapProgressFill.style.width = `${Math.round((masteredCount / 39) * 100)}%`;

    arcadeBestScore.textContent = `Best Score: ${state.fishBestScore || 0}`;
    btnPlayFish.disabled = (state.tokens || 0) < 1;
  };

  const showView = (viewName) => {
    FISHGAME.stop();
    AUDIO.stopVerse();
    viewMap.classList.toggle("hidden", viewName !== "map");
    viewLesson.classList.toggle("hidden", viewName !== "lesson");
    viewFishgame.classList.toggle("hidden", viewName !== "fishgame");

    btnHome.classList.toggle("hidden", viewName === "map");
    if (viewName === "map") {
      hudSubtitle.textContent = "13 Stepping Stones to Memorize";
      renderMap();
    } else if (viewName === "lesson") {
      hudSubtitle.textContent = `Article of Faith ${activeArticleId}`;
    } else if (viewName === "fishgame") {
      hudSubtitle.textContent = "Stream Fish Arcade";
    }
  };

  // =========================================================
  // Map Rendering
  // =========================================================
  const renderMap = () => {
    updateHud();
    articlesGrid.innerHTML = "";

    ARTICLES.forEach((article) => {
      const doneTiers = (state.mastered[String(article.id)] || []).filter((t) => t >= 1 && t <= 3);
      const isMastered = doneTiers.length === 3;

      if (currentFilter === "mastered" && !isMastered) return;
      if (currentFilter === "in-progress" && (doneTiers.length === 0 || isMastered)) return;

      const card = document.createElement("article");
      card.className = `article-card${isMastered ? " is-mastered" : ""}`;

      const nextTier = [1, 2, 3].find((t) => !doneTiers.includes(t)) || 1;

      const paddedId = String(article.id).padStart(2, "0");
      card.innerHTML = `
        <div>
          <div class="article-card-banner" data-article="${article.id}">
            <img src="assets/bg/bg_${paddedId}.webp" alt="" loading="lazy" onerror="this.style.display='none'">
          </div>
          <div class="article-card-top">
            <span class="article-num-badge">Article ${article.id}</span>
            <span>${isMastered ? "👑 Mastered" : `${doneTiers.length}/3 Tiers`}</span>
          </div>
          <h3 class="article-theme-title">${article.title}</h3>
          <p class="article-preview">${article.text}</p>
        </div>
        <div class="tier-dots" role="group" aria-label="Article ${article.id} Tiers">
          ${[1, 2, 3]
            .map((t) => {
              const done = doneTiers.includes(t);
              return `<button type="button" class="tier-dot tier-dot-btn${done ? " done" : ""}" data-tier="${t}">
                <span>${done ? "⭐" : `T${t}`}</span>
                <span>${["Choice", "Phrases", "Mastery"][t - 1]}</span>
              </button>`;
            })
            .join("")}
        </div>
        <button type="button" class="btn btn-primary btn-chunky card-cta">
          ${isMastered ? "Practice Again" : doneTiers.length === 0 ? "Start Tier 1" : `Continue Tier ${nextTier}`}
        </button>
      `;

      card.querySelectorAll(".tier-dot-btn").forEach((dotBtn) => {
        dotBtn.addEventListener("click", () => {
          AUDIO.playTap();
          openLesson(article.id, Number(dotBtn.dataset.tier));
        });
      });

      card.querySelector(".card-cta").addEventListener("click", () => {
        AUDIO.playTap();
        openLesson(article.id, nextTier);
      });

      articlesGrid.appendChild(card);
    });

    if (articlesGrid.children.length === 0) {
      const empty = document.createElement("p");
      empty.style.gridColumn = "1 / -1";
      empty.style.textAlign = "center";
      empty.style.fontWeight = "700";
      empty.style.color = "#6a635b";
      empty.textContent = "No Articles match this filter yet. Keep practicing!";
      articlesGrid.appendChild(empty);
    }
  };

  // =========================================================
  // Lesson Runner & Background Fallback
  // =========================================================
  const loadLessonBackground = (articleId) => {
    lessonBg.dataset.article = String(articleId);
    const padded = String(articleId).padStart(2, "0");
    const src = `assets/bg/bg_${padded}.webp`;

    lessonBgImg.classList.remove("loaded");
    lessonBgImg.style.display = "";
    lessonBgImg.onload = () => {
      lessonBgImg.classList.add("loaded");
    };
    lessonBgImg.onerror = () => {
      lessonBgImg.classList.remove("loaded");
      lessonBgImg.style.display = "none";
    };
    lessonBgImg.src = src;
  };

  const openLesson = (articleId, tier) => {
    activeArticleId = articleId;
    activeTier = tier;
    STORAGE.setLastPracticedArticle(articleId);
    const article = ARTICLES.find((a) => a.id === articleId);
    if (!article) return;

    showView("lesson");
    loadLessonBackground(articleId);
    lessonArticleNum.textContent = `Article ${article.id}: ${article.title}`;

    const doneTiers = STORAGE.load().mastered[String(articleId)] || [];
    tierTabs.querySelectorAll(".tier-tab").forEach((tab) => {
      const t = Number(tab.dataset.tier);
      tab.classList.toggle("active", t === tier);
      tab.classList.toggle("completed", doneTiers.includes(t));
      tab.onclick = () => {
        AUDIO.playTap();
        openLesson(articleId, t);
      };
    });

    LESSONS.createController({
      article,
      tier,
      stageEl: lessonStage,
      instructionEl: lessonInstruction,
      tierLabelEl: lessonTierLabel,
      progressFillEl: lessonProgressFill,
      feedbackEl: lessonFeedback,
      primaryBtn: btnLessonPrimary,
      secondaryBtn: btnLessonSecondary,
      onVictory: (id, completedTier) => {
        const result = STORAGE.recordLessonCompletion(id, completedTier);
        updateHud();
        AUDIO.playVictory();
        launchConfetti();

        const tokenMsg = result.earnedToken
          ? " 🎉 3 Stars earned! +1 🐟 Stream Token unlocked!"
          : "";
        lessonFeedback.className = "lesson-feedback success";
        lessonFeedback.textContent = `Awesome job! +1 ⭐ Star!${tokenMsg}`;
        lessonFeedback.classList.remove("hidden");

        // Update tier tab completion badge
        const updatedDone = result.state.mastered[String(id)] || [];
        tierTabs.querySelectorAll(".tier-tab").forEach((tab) => {
          tab.classList.toggle("completed", updatedDone.includes(Number(tab.dataset.tier)));
        });

        btnLessonSecondary.classList.add("hidden");
        if (completedTier < 3) {
          btnLessonPrimary.textContent = `Next: Tier ${completedTier + 1} →`;
          btnLessonPrimary.onclick = () => {
            AUDIO.playTap();
            openLesson(id, completedTier + 1);
          };
        } else {
          btnLessonPrimary.textContent = "Back to Quest Map 👑";
          btnLessonPrimary.onclick = () => {
            AUDIO.playTap();
            showView("map");
          };
        }
      }
    });
  };

  // =========================================================
  // Stream Fish Arcade Launcher
  // =========================================================
  const launchFishArcade = () => {
    const spent = STORAGE.spendToken();
    if (!spent.ok) {
      updateHud();
      return;
    }
    updateHud();
    showView("fishgame");

    FISHGAME.start({
      articles: ARTICLES,
      initialArticleId: spent.state.lastPracticedArticleId || 1,
      canvas: document.getElementById("fish-canvas"),
      timerEl: document.getElementById("fish-timer"),
      articleSelectEl: document.getElementById("fish-article-select"),
      growthFillEl: document.getElementById("fish-growth-fill"),
      streakEl: document.getElementById("fish-streak"),
      scoreEl: document.getElementById("fish-score"),
      sentenceTextEl: document.getElementById("fish-sentence-text"),
      hearWordBtn: document.getElementById("btn-fish-hear-word"),
      overlayEl: document.getElementById("fish-overlay"),
      modalTitleEl: document.getElementById("fish-modal-title"),
      modalMsgEl: document.getElementById("fish-modal-msg"),
      modalStatsEl: document.getElementById("fish-modal-stats"),
      replayBtn: document.getElementById("btn-fish-replay"),
      exitBtn: document.getElementById("btn-fish-exit"),
      onArticleChange: (articleId) => {
        STORAGE.setLastPracticedArticle(articleId);
      },
      onGameOver: (score) => {
        const updated = STORAGE.updateFishBestScore(score);
        updateHud();
        return updated;
      },
      onReplayRequest: () => {
        AUDIO.playTap();
        launchFishArcade();
      },
      onExit: () => {
        AUDIO.playTap();
        showView("map");
      }
    });
  };

  // =========================================================
  // Event Wiring
  // =========================================================
  btnHome.addEventListener("click", () => {
    AUDIO.playTap();
    showView("map");
  });

  btnSound.addEventListener("click", () => {
    const next = !state.soundEnabled;
    state = STORAGE.setSoundEnabled(next);
    AUDIO.setEnabled(next);
    soundIcon.textContent = next ? "🔊" : "🔇";
    if (next) AUDIO.playTap();
  });

  btnPlayFish.addEventListener("click", () => {
    AUDIO.playTap();
    launchFishArcade();
  });

  document.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      AUDIO.playTap();
      document.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      currentFilter = chip.dataset.filter;
      renderMap();
    });
  });

  btnListenVerse.addEventListener("click", () => {
    if (AUDIO.AudioPlayer.isVersePlaying()) {
      AUDIO.stopVerse();
      return;
    }
    AUDIO.AudioPlayer.playVerse(activeArticleId, (isPlaying) => {
      btnListenVerse.textContent = isPlaying ? "🔊 Playing..." : "🔊 Listen to Verse";
      btnListenVerse.classList.toggle("is-playing", isPlaying);
    });
  });

  btnPeekReference.addEventListener("click", () => {
    AUDIO.playTap();
    const article = ARTICLES.find((a) => a.id === activeArticleId);
    if (!article) return;
    refModalTitle.textContent = `Article of Faith ${article.id} — ${article.title}`;
    refModalText.textContent = article.text;
    modalReference.classList.remove("hidden");
  });

  const closeRefModal = () => modalReference.classList.add("hidden");
  btnCloseRef.addEventListener("click", closeRefModal);
  btnCloseRef2.addEventListener("click", closeRefModal);
  modalReference.addEventListener("click", (e) => {
    if (e.target === modalReference) closeRefModal();
  });

  // Initial Boot
  showView("map");
})();
