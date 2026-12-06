/**
 * Gated 45-second HTML5 Canvas Mini-Game: Stream Fish Adventure
 */
window.AOF_FISHGAME = (() => {
  const GAME_WIDTH = 900;
  const GAME_HEIGHT = 540;
  const GAME_DURATION = 45;

  const TIER_SPECS = [
    { tier: 0, name: "Tiny Fry", radius: 10, color: "#fde047", belly: "#fef9c3", points: 10 },
    { tier: 1, name: "Minnow", radius: 16, color: "#fb923c", belly: "#ffedd5", points: 20 },
    { tier: 2, name: "Perch", radius: 24, color: "#4ade80", belly: "#dcfce7", points: 35 },
    { tier: 3, name: "Trout", radius: 33, color: "#38bdf8", belly: "#e0f2fe", points: 55 },
    { tier: 4, name: "Salmon", radius: 43, color: "#f472b6", belly: "#fce7f3", points: 80 },
    { tier: 5, name: "River King", radius: 55, color: "#a78bfa", belly: "#ede9fe", points: 120 }
  ];

  const GROWTH_THRESHOLDS = [0, 4, 9, 15, 22]; // Fish eaten needed for Tiers 1..5

  let rafId = null;
  let running = false;

  const start = ({
    canvas,
    timerEl,
    sizeLabelEl,
    growthFillEl,
    heartsEl,
    scoreEl,
    overlayEl,
    modalTitleEl,
    modalMsgEl,
    modalStatsEl,
    replayBtn,
    exitBtn,
    onGameOver,
    onReplayRequest,
    onExit
  }) => {
    stop();

    const ctx = canvas.getContext("2d");
    let lastTime = performance.now();
    let timeLeft = GAME_DURATION;
    let score = 0;
    let fishEaten = 0;
    let hearts = 3;
    let invulnTimer = 0;

    const player = {
      x: GAME_WIDTH * 0.25,
      y: GAME_HEIGHT * 0.5,
      vx: 0,
      vy: 0,
      tier: 1,
      facingRight: true,
      tailPhase: 0
    };

    let pointerTarget = null;
    const keys = new Set();
    const fishes = [];
    const bubbles = [];
    const floatingTexts = [];

    for (let i = 0; i < 18; i++) {
      bubbles.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        r: 2 + Math.random() * 5,
        speed: 18 + Math.random() * 28
      });
    }

    const spawnFish = (forceSmall = false) => {
      const fromLeft = Math.random() < 0.5;
      let tier;
      if (forceSmall) {
        tier = Math.floor(Math.random() * player.tier);
      } else {
        const maxSpawn = Math.min(5, player.tier + 2);
        const minSpawn = Math.max(0, player.tier - 2);
        // Bias slightly toward edible fish so gameplay stays fun and fast
        if (Math.random() < 0.65) {
          tier = Math.floor(Math.random() * player.tier);
        } else {
          tier = minSpawn + Math.floor(Math.random() * (maxSpawn - minSpawn + 1));
        }
      }

      const spec = TIER_SPECS[tier];
      const speed = (65 + Math.random() * 85) * (fromLeft ? 1 : -1) * (1 + (5 - tier) * 0.05);

      fishes.push({
        x: fromLeft ? -spec.radius * 2 : GAME_WIDTH + spec.radius * 2,
        y: spec.radius + 20 + Math.random() * (GAME_HEIGHT - spec.radius * 2 - 50),
        vx: speed,
        vy: (Math.random() - 0.5) * 20,
        tier,
        radius: spec.radius,
        color: spec.color,
        belly: spec.belly,
        tailPhase: Math.random() * Math.PI * 2
      });
    };

    for (let i = 0; i < 12; i++) {
      spawnFish(i < 6);
    }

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
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };

    const updateHud = () => {
      timerEl.textContent = `${Math.ceil(timeLeft)}s`;
      const spec = TIER_SPECS[player.tier];
      sizeLabelEl.textContent = `${player.tier} / 5 (${spec.name})`;

      if (player.tier >= 5) {
        growthFillEl.style.width = "100%";
      } else {
        const prevT = GROWTH_THRESHOLDS[player.tier - 1];
        const nextT = GROWTH_THRESHOLDS[player.tier];
        const pct = Math.min(100, ((fishEaten - prevT) / (nextT - prevT)) * 100);
        growthFillEl.style.width = `${Math.max(0, pct)}%`;
      }

      heartsEl.textContent = "❤️".repeat(Math.max(0, hearts)) + "🤍".repeat(Math.max(0, 3 - hearts));
      scoreEl.textContent = String(score);
    };

    const drawFish = (x, y, radius, color, belly, facingRight, tailPhase, isPlayer, edibleHint) => {
      ctx.save();
      ctx.translate(x, y);
      if (!facingRight) ctx.scale(-1, 1);

      const wag = Math.sin(tailPhase) * 0.24;

      // Tail fin
      ctx.save();
      ctx.translate(-radius * 0.85, 0);
      ctx.rotate(wag);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-radius * 0.72, -radius * 0.55);
      ctx.lineTo(-radius * 0.72, radius * 0.55);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();

      // Body
      ctx.beginPath();
      ctx.ellipse(0, 0, radius, radius * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Belly highlight
      ctx.beginPath();
      ctx.ellipse(radius * 0.08, radius * 0.2, radius * 0.65, radius * 0.34, 0, 0, Math.PI * 2);
      ctx.fillStyle = belly;
      ctx.fill();

      // Player crown/glow ring
      if (isPlayer) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius + 3, radius * 0.68 + 3, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (edibleHint === "danger") {
        ctx.strokeStyle = "rgba(239, 68, 68, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius + 2, radius * 0.68 + 2, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Eye
      ctx.beginPath();
      ctx.arc(radius * 0.48, -radius * 0.16, Math.max(2.5, radius * 0.16), 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(radius * 0.53, -radius * 0.16, Math.max(1.4, radius * 0.08), 0, Math.PI * 2);
      ctx.fillStyle = "#0f172a";
      ctx.fill();

      ctx.restore();
    };

    const endGame = (reason) => {
      running = false;
      cleanupListeners();
      if (rafId) cancelAnimationFrame(rafId);

      const saved = onGameOver(score);
      overlayEl.classList.remove("hidden");
      modalTitleEl.textContent = reason === "hearts" ? "Ouch! Big Fish!" : "Time's Up!";
      modalMsgEl.textContent =
        reason === "hearts"
          ? "Watch out for bigger fish until you grow! Great swim!"
          : "Awesome swimming in the stream!";

      modalStatsEl.classList.remove("hidden");
      modalStatsEl.innerHTML = `
        Score: <strong>${score}</strong><br>
        Fish Eaten: <strong>${fishEaten}</strong> &bull; Max Tier: <strong>${player.tier} / 5</strong><br>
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
    running = true;
    updateHud();

    const loop = (now) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      timeLeft = Math.max(0, timeLeft - dt);
      if (invulnTimer > 0) invulnTimer = Math.max(0, invulnTimer - dt);

      // Player movement
      const speed = 290;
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
          const factor = Math.min(1, dist / 45);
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

      const pRadius = TIER_SPECS[player.tier].radius;
      player.x = Math.max(pRadius, Math.min(GAME_WIDTH - pRadius, player.x));
      player.y = Math.max(pRadius, Math.min(GAME_HEIGHT - pRadius - 24, player.y));

      // Update bubbles
      bubbles.forEach((b) => {
        b.y -= b.speed * dt;
        if (b.y < -10) {
          b.y = GAME_HEIGHT + 10;
          b.x = Math.random() * GAME_WIDTH;
        }
      });

      // Update & collide fishes
      for (let i = fishes.length - 1; i >= 0; i--) {
        const f = fishes[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.tailPhase += dt * 7;

        if (f.y < f.radius + 10 || f.y > GAME_HEIGHT - f.radius - 30) {
          f.vy *= -1;
        }

        if (f.x < -120 || f.x > GAME_WIDTH + 120) {
          fishes.splice(i, 1);
          spawnFish();
          continue;
        }

        const dist = Math.hypot(f.x - player.x, f.y - player.y);
        if (dist < pRadius * 0.78 + f.radius * 0.78) {
          if (f.tier < player.tier) {
            // Eat smaller fish!
            fishes.splice(i, 1);
            spawnFish();
            fishEaten += 1;
            const pts = TIER_SPECS[f.tier].points;
            score += pts;
            window.AOF_AUDIO.playChomp();
            floatingTexts.push({ x: f.x, y: f.y, text: `+${pts}`, life: 0.8, color: "#fef08a" });

            if (player.tier < 5 && fishEaten >= GROWTH_THRESHOLDS[player.tier]) {
              player.tier += 1;
              window.AOF_AUDIO.playLevelUp();
              floatingTexts.push({
                x: player.x,
                y: player.y - pRadius - 10,
                text: `GREW! ${TIER_SPECS[player.tier].name}!`,
                life: 1.3,
                color: "#86efac"
              });
            }
          } else if (f.tier > player.tier && invulnTimer <= 0) {
            // Hit by larger fish
            hearts -= 1;
            invulnTimer = 1.5;
            window.AOF_AUDIO.playBonk();
            floatingTexts.push({ x: player.x, y: player.y - pRadius, text: "OUCH!", life: 0.9, color: "#fca5a5" });
            if (hearts <= 0) {
              updateHud();
              endGame("hearts");
              return;
            }
          }
        }
      }

      while (fishes.length < 13) {
        spawnFish();
      }

      // Floating texts
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        floatingTexts[i].y -= 38 * dt;
        floatingTexts[i].life -= dt;
        if (floatingTexts[i].life <= 0) floatingTexts.splice(i, 1);
      }

      // Draw stream background
      const grad = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
      grad.addColorStop(0, "#38bdf8");
      grad.addColorStop(0.55, "#0284c7");
      grad.addColorStop(1, "#0369a1");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

      // Sandy stream bed
      ctx.fillStyle = "#d97706";
      ctx.fillRect(0, GAME_HEIGHT - 24, GAME_WIDTH, 24);
      ctx.fillStyle = "#f59e0b";
      ctx.fillRect(0, GAME_HEIGHT - 24, GAME_WIDTH, 6);

      // Bubbles
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      bubbles.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Other fish
      fishes.forEach((f) => {
        const hint = f.tier > player.tier ? "danger" : "safe";
        drawFish(f.x, f.y, f.radius, f.color, f.belly, f.vx >= 0, f.tailPhase, false, hint);
      });

      // Player fish (blink when invulnerable)
      if (invulnTimer <= 0 || Math.floor(invulnTimer * 10) % 2 === 0) {
        const pSpec = TIER_SPECS[player.tier];
        drawFish(player.x, player.y, pSpec.radius, "#facc15", "#fef9c3", player.facingRight, player.tailPhase, true, "player");
      }

      // Floating score text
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
        endGame("time");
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
