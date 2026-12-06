/**
 * Gated 45-second HTML5 Canvas Mini-Game: Word-Hunt Stream Fish Arcade
 */
window.AOF_FISHGAME = (() => {
  const GAME_WIDTH = 900;
  const GAME_HEIGHT = 500;
  const GAME_DURATION = 45;
  const MIN_FISH = 6;
  const MAX_FISH = 8;
  const TARGET_FISH_MIN = 2;

  const FISH_PALETTE = [
    { body: "#fb923c", belly: "#ffedd5" },
    { body: "#4ade80", belly: "#dcfce7" },
    { body: "#38bdf8", belly: "#e0f2fe" },
    { body: "#f472b6", belly: "#fce7f3" },
    { body: "#a78bfa", belly: "#ede9fe" },
    { body: "#facc15", belly: "#fef9c3" }
  ];

  let rafId = null;
  let running = false;

  const normalizeWord = (w) => String(w || "").toLowerCase().replace(/[^a-z']/g, "");

  const extractArticleWords = (article) => {
    return article.text
      .replace(/—/g, " ")
      .split(/\s+/)
      .filter(Boolean)
      .map((raw) => ({
        display: raw.replace(/^[("']+|[.,;:!?"')]+$/g, "") || raw,
        norm: normalizeWord(raw)
      }))
      .filter((w) => w.norm.length > 0);
  };

  const start = ({
    articles,
    initialArticleId,
    canvas,
    timerEl,
    articleSelectEl,
    growthFillEl,
    streakEl,
    scoreEl,
    sentenceTextEl,
    hearWordBtn,
    overlayEl,
    modalTitleEl,
    modalMsgEl,
    modalStatsEl,
    replayBtn,
    exitBtn,
    onArticleChange,
    onGameOver,
    onReplayRequest,
    onExit
  }) => {
    stop();

    const ctx = canvas.getContext("2d");
    let lastTime = performance.now();
    let timeLeft = GAME_DURATION;
    let score = 0;
    let streak = 0;
    let wordsEaten = 0;
    let versesCompleted = 0;
    let bounceCooldown = 0;

    let currentArticle = articles.find((a) => a.id === initialArticleId) || articles[0];
    let articleWords = extractArticleWords(currentArticle);
    let wordIndex = 0;

    // Populate Article selector
    articleSelectEl.innerHTML = articles
      .map((a) => `<option value="${a.id}"${a.id === currentArticle.id ? " selected" : ""}>AOF ${a.id}: ${a.title}</option>`)
      .join("");

    const player = {
      x: GAME_WIDTH * 0.2,
      y: GAME_HEIGHT * 0.5,
      vx: 0,
      vy: 0,
      radius: 22,
      facingRight: true,
      tailPhase: 0
    };

    let pointerTarget = null;
    const keys = new Set();
    const fishes = [];
    const bubbles = [];
    const floatingTexts = [];

    for (let i = 0; i < 16; i++) {
      bubbles.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        r: 2 + Math.random() * 4.5,
        speed: 18 + Math.random() * 26
      });
    }

    const pickDistractorWord = (targetNorm) => {
      const localWords = articleWords.map((w) => w.display);
      const sharedPool = window.AOF_WORD_POOL || [];
      const combined = [...(currentArticle.distractorWords || []), ...localWords, ...sharedPool];
      for (let tries = 0; tries < 20; tries++) {
        const candidate = combined[Math.floor(Math.random() * combined.length)];
        if (candidate && normalizeWord(candidate) !== targetNorm) {
          return candidate;
        }
      }
      return "faith";
    };

    const spawnWordFish = (isTarget) => {
      const targetObj = articleWords[wordIndex] || { display: "believe", norm: "believe" };
      const wordLabel = isTarget ? targetObj.display : pickDistractorWord(targetObj.norm);
      const norm = normalizeWord(wordLabel);
      const fromLeft = Math.random() < 0.5;
      const palette = FISH_PALETTE[Math.floor(Math.random() * FISH_PALETTE.length)];
      const rx = Math.max(46, Math.min(82, wordLabel.length * 6.5 + 24));
      const ry = 26;
      const speed = (65 + Math.random() * 75) * (fromLeft ? 1 : -1);

      fishes.push({
        x: fromLeft ? -rx * 1.8 : GAME_WIDTH + rx * 1.8,
        y: ry + 18 + Math.random() * (GAME_HEIGHT - ry * 2 - 48),
        vx: speed,
        vy: (Math.random() - 0.5) * 22,
        rx,
        ry,
        word: wordLabel,
        norm,
        color: palette.body,
        belly: palette.belly,
        tailPhase: Math.random() * Math.PI * 2
      });
    };

    const ensureFishPopulation = () => {
      const targetNorm = (articleWords[wordIndex] || { norm: "" }).norm;
      let targetCount = fishes.filter((f) => f.norm === targetNorm).length;

      while (fishes.length < MIN_FISH || targetCount < TARGET_FISH_MIN) {
        const needTarget = targetCount < TARGET_FISH_MIN;
        spawnWordFish(needTarget);
        if (needTarget) targetCount++;
        if (fishes.length >= MAX_FISH && targetCount >= TARGET_FISH_MIN) break;
      }
    };

    const refreshDistractorsForNewWord = () => {
      const targetNorm = (articleWords[wordIndex] || { norm: "" }).norm;
      let targetCount = fishes.filter((f) => f.norm === targetNorm).length;
      for (const f of fishes) {
        if (targetCount >= TARGET_FISH_MIN + 1) break;
        if (f.norm !== targetNorm) {
          const targetObj = articleWords[wordIndex];
          f.word = targetObj.display;
          f.norm = targetObj.norm;
          f.rx = Math.max(46, Math.min(82, f.word.length * 6.5 + 24));
          targetCount++;
        }
      }
      ensureFishPopulation();
    };

    const updateSentenceBanner = () => {
      const startIdx = Math.max(0, wordIndex - 8);
      const prefix = startIdx > 0 ? "... " : "";
      const built = articleWords
        .slice(startIdx, wordIndex)
        .map((w) => w.display)
        .join(" ");
      const hasMore = wordIndex < articleWords.length - 1 ? " ..." : "";
      sentenceTextEl.innerHTML = `${prefix}${built ? built + " " : ""}<span class="fish-target-blank">[ ___ ]</span>${hasMore}`;
    };

    const updateHud = () => {
      timerEl.textContent = `${Math.ceil(timeLeft)}s`;
      streakEl.textContent = `${streak}🔥`;
      scoreEl.textContent = String(score);
      const pct = articleWords.length ? (wordIndex / articleWords.length) * 100 : 0;
      growthFillEl.style.width = `${Math.round(pct)}%`;
    };

    const onSelectChange = () => {
      const nextId = Number(articleSelectEl.value);
      const found = articles.find((a) => a.id === nextId);
      if (!found) return;
      currentArticle = found;
      articleWords = extractArticleWords(currentArticle);
      wordIndex = 0;
      fishes.length = 0;
      ensureFishPopulation();
      updateSentenceBanner();
      updateHud();
      if (onArticleChange) onArticleChange(nextId);
    };

    const onHearWordClick = () => {
      const targetObj = articleWords[wordIndex];
      if (targetObj) {
        window.AOF_AUDIO.playWord(targetObj.norm);
      }
    };

    articleSelectEl.addEventListener("change", onSelectChange);
    hearWordBtn.addEventListener("click", onHearWordClick);

    const toCanvasCoords = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * GAME_WIDTH,
        y: ((clientY - rect.top) / rect.height) * GAME_HEIGHT
      };
    };

    const onPointerDown = (e) => {
      pointerTarget = toCanvasCoords(e.clientX, e.clientY);
    };
    const onPointerMove = (e) => {
      if (e.buttons > 0 || e.pointerType === "mouse" || e.pointerType === "touch") {
        pointerTarget = toCanvasCoords(e.clientX, e.clientY);
      }
    };
    const onPointerLeave = () => {
      pointerTarget = null;
    };
    const onKeyDown = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d", "W", "A", "S", "D"].includes(e.key)) {
        e.preventDefault();
        keys.add(e.key.toLowerCase());
        pointerTarget = null;
      }
    };
    const onKeyUp = (e) => {
      keys.delete(e.key.toLowerCase());
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const cleanupListeners = () => {
      articleSelectEl.removeEventListener("change", onSelectChange);
      hearWordBtn.removeEventListener("click", onHearWordClick);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };

    const drawPlayerFish = () => {
      const r = player.radius;
      ctx.save();
      ctx.translate(player.x, player.y);
      if (!player.facingRight) ctx.scale(-1, 1);

      const wag = Math.sin(player.tailPhase) * 0.25;
      ctx.save();
      ctx.translate(-r * 0.85, 0);
      ctx.rotate(wag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-r * 0.72, -r * 0.55);
      ctx.lineTo(-r * 0.72, r * 0.55);
      ctx.closePath();
      ctx.fillStyle = "#f59e0b";
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.7, 0, 0, Math.PI * 2);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(r * 0.45, -r * 0.16, Math.max(3, r * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(r * 0.5, -r * 0.16, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();

      ctx.restore();
    };

    const drawWordFish = (f) => {
      const facingRight = f.vx >= 0;
      ctx.save();
      ctx.translate(f.x, f.y);

      // Tail & Body (flipped when swimming left)
      ctx.save();
      if (!facingRight) ctx.scale(-1, 1);

      const wag = Math.sin(f.tailPhase) * 0.22;
      ctx.save();
      ctx.translate(-f.rx * 0.88, 0);
      ctx.rotate(wag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-18, -14);
      ctx.lineTo(-18, 14);
      ctx.closePath();
      ctx.fillStyle = f.color;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(0, 0, f.rx, f.ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = f.color;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(0, f.ry * 0.22, f.rx * 0.72, f.ry * 0.48, 0, 0, Math.PI * 2);
      ctx.fillStyle = f.belly;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(f.rx * 0.68, -f.ry * 0.22, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(f.rx * 0.71, -f.ry * 0.22, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();

      ctx.restore();

      // Readable word label upright across the fish side
      ctx.font = "800 16px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#0f172a";
      ctx.fillText(f.word, 0, 2);

      ctx.restore();
    };

    const endGame = () => {
      running = false;
      cleanupListeners();
      if (rafId) cancelAnimationFrame(rafId);

      const saved = onGameOver(score);
      overlayEl.classList.remove("hidden");
      modalTitleEl.textContent = "Time's Up!";
      modalMsgEl.textContent = `Great word hunting on Article ${currentArticle.id}!`;

      modalStatsEl.classList.remove("hidden");
      modalStatsEl.innerHTML = `
        Score: <strong>${score}</strong><br>
        Words Caught: <strong>${wordsEaten}</strong> &bull; Verses Completed: <strong>${versesCompleted}</strong><br>
        Best Score: <strong>${saved.fishBestScore}</strong>
      `;

      if (saved.tokens >= 1) {
        replayBtn.classList.remove("hidden");
        replayBtn.onclick = () => onReplayRequest();
      } else {
        replayBtn.classList.add("hidden");
      }
      exitBtn.onclick = () => onExit();
    };

    overlayEl.classList.add("hidden");
    ensureFishPopulation();
    updateSentenceBanner();
    updateHud();
    running = true;

    const loop = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      timeLeft = Math.max(0, timeLeft - dt);
      if (bounceCooldown > 0) bounceCooldown = Math.max(0, bounceCooldown - dt);

      const speed = 310;
      let moveX = 0;
      let moveY = 0;

      if (keys.has("arrowleft") || keys.has("a")) moveX -= 1;
      if (keys.has("arrowright") || keys.has("d")) moveX += 1;
      if (keys.has("arrowup") || keys.has("w")) moveY -= 1;
      if (keys.has("arrowdown") || keys.has("s")) moveY += 1;

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY);
        player.vx = (moveX / len) * speed;
        player.vy = (moveY / len) * speed;
      } else if (pointerTarget) {
        const dx = pointerTarget.x - player.x;
        const dy = pointerTarget.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 8) {
          const factor = Math.min(1, dist / 42);
          player.vx = (dx / dist) * speed * factor;
          player.vy = (dy / dist) * speed * factor;
        } else {
          player.vx *= 0.8;
          player.vy *= 0.8;
        }
      } else {
        player.vx *= 0.88;
        player.vy *= 0.88;
      }

      player.x += player.vx * dt;
      player.y += player.vy * dt;
      if (Math.abs(player.vx) > 8) {
        player.facingRight = player.vx > 0;
      }
      player.tailPhase += dt * (6 + Math.hypot(player.vx, player.vy) * 0.03);

      player.x = Math.max(player.radius, Math.min(GAME_WIDTH - player.radius, player.x));
      player.y = Math.max(player.radius, Math.min(GAME_HEIGHT - player.radius - 24, player.y));

      bubbles.forEach((b) => {
        b.y -= b.speed * dt;
        if (b.y < -10) {
          b.y = GAME_HEIGHT + 10;
          b.x = Math.random() * GAME_WIDTH;
        }
      });

      const targetObj = articleWords[wordIndex] || { norm: "" };

      for (let i = fishes.length - 1; i >= 0; i--) {
        const f = fishes[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.tailPhase += dt * 7;

        if (f.y < f.ry + 10 || f.y > GAME_HEIGHT - f.ry - 30) {
          f.vy *= -1;
        }

        if (f.x < -140 || f.x > GAME_WIDTH + 140) {
          fishes.splice(i, 1);
          continue;
        }

        const dx = player.x - f.x;
        const dy = player.y - f.y;
        const hitX = Math.abs(dx) < f.rx * 0.78 + player.radius * 0.72;
        const hitY = Math.abs(dy) < f.ry * 0.82 + player.radius * 0.72;

        if (hitX && hitY) {
          if (f.norm === targetObj.norm) {
            fishes.splice(i, 1);
            wordsEaten += 1;
            streak += 1;
            const pts = 20 + streak * 5;
            score += pts;
            player.radius = Math.min(44, player.radius + 1.2);

            window.AOF_AUDIO.playWord(targetObj.norm, window.AOF_AUDIO.playChomp);
            floatingTexts.push({ x: f.x, y: f.y, text: `+${pts}`, life: 0.85, color: "#fef08a" });

            wordIndex += 1;
            if (wordIndex >= articleWords.length) {
              versesCompleted += 1;
              score += 150;
              wordIndex = 0;
              window.AOF_AUDIO.playVictory();
              floatingTexts.push({
                x: GAME_WIDTH / 2,
                y: GAME_HEIGHT / 2,
                text: "ARTICLE COMPLETE! +150",
                life: 1.5,
                color: "#86efac"
              });
            }
            refreshDistractorsForNewWord();
            updateSentenceBanner();
          } else if (bounceCooldown <= 0) {
            // Gentle bounce + bonk sound without ending timer
            bounceCooldown = 0.55;
            streak = 0;
            const angle = Math.atan2(dy, dx);
            player.x += Math.cos(angle) * 28;
            player.y += Math.sin(angle) * 28;
            player.vx = Math.cos(angle) * 180;
            player.vy = Math.sin(angle) * 180;
            window.AOF_AUDIO.playBonk();
            floatingTexts.push({ x: player.x, y: player.y - player.radius, text: "Wrong word!", life: 0.75, color: "#fca5a5" });
          }
        }
      }

      ensureFishPopulation();

      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].y -= 36 * dt;
        floatingTexts[i].life -= dt;
        if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
      }

      const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.55, "#0284c7");
      grad.addColorStop(1, "#0369a1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      ctx.fillStyle = "#d97706";
      ctx.fillRect(0, GAME_HEIGHT - 24, GAME_WIDTH, 24);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(0, GAME_HEIGHT - 24, GAME_WIDTH, 6);

      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      bubbles.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      fishes.forEach(drawWordFish);
      drawPlayerFish();

      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      floatingTexts.forEach((ft) => {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      });
      ctx.globalAlpha = 1;

      updateHud();

      if (timeLeft <= 0) {
        endGame();
        return;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
  };

  const stop = () => {
    running = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return { start, stop };
})();
