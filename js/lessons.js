/**
 * 4-Tier Progressive Learning Engine for Articles of Faith Quest
 */
window.AOF_LESSONS = (() => {
  const TIER_INFO = {
    1: {
      label: "Tier 1: Word Choice",
      instruction: "Tap the missing words below to complete the Article of Faith."
    },
    2: {
      label: "Tier 2: Phrase Builder",
      instruction: "Tap the phrase tiles in order to build the Article. Watch out for 2 trick tiles!"
    },
    3: {
      label: "Tier 3: Full Mastery",
      instruction: "Tap every word in order to build the full Article, or switch to Typing!"
    }
  };

  const shuffle = (arr) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const normalizeWord = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/[^a-z0-9']/g, "")
      .trim();

  const normalizeFullText = (str) =>
    String(str || "")
      .toLowerCase()
      .replace(/[’']/g, "'")
      .replace(/[—–-]+/g, " ")
      .replace(/[^a-z0-9'\s]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  /**
   * Splits article text into word tokens while keeping punctuation attached cleanly.
   */
  const tokenizeText = (text) => {
    const rawParts = text.replace(/—/g, "— ").split(/\s+/).filter(Boolean);
    return rawParts.map((raw) => {
      const match = raw.match(/^([^a-zA-Z0-9']*)([a-zA-Z0-9']+)([^a-zA-Z0-9']*)$/);
      if (!match) {
        return { raw, lead: "", core: raw, trail: "", isWord: false };
      }
      return {
        raw,
        lead: match[1],
        core: match[2],
        trail: match[3],
        isWord: true
      };
    });
  };

  /**
   * Selects N distinct token indices matching the article's keyWords (or content words),
   * rotating across verse sections on consecutive Tier 1 attempts.
   */
  const pickDynamicTier1Indices = (tokens, keyWords, count, attempt) => {
    const stopwords = new Set([
      "that", "this", "with", "from", "they", "will", "have", "were", "been",
      "into", "upon", "also", "what", "when", "where", "many", "more", "such",
      "than", "then", "them", "some", "only", "there", "these", "those", "their"
    ]);
    const keySet = new Set(keyWords.map(normalizeWord));
    const keyCandidates = [];
    const extraContentCandidates = [];
    const seenNormalized = new Set();

    tokens.forEach((tok, idx) => {
      if (!tok.isWord) return;
      const norm = normalizeWord(tok.core);
      if (seenNormalized.has(norm)) return;
      if (keySet.has(norm)) {
        keyCandidates.push(idx);
        seenNormalized.add(norm);
      } else if (norm.length >= 4 && !stopwords.has(norm)) {
        extraContentCandidates.push(idx);
        seenNormalized.add(norm);
      }
    });

    const pool = [...keyCandidates];
    if (pool.length < count + 2) {
      pool.push(...extraContentCandidates);
    }
    pool.sort((a, b) => a - b);

    if (pool.length <= count) return pool;

    // Partition into 3 sections (Beginning, Middle, End) and rotate primary section
    const sectionSize = Math.ceil(pool.length / 3);
    const sections = [
      pool.slice(0, sectionSize),
      pool.slice(sectionSize, sectionSize * 2),
      pool.slice(sectionSize * 2)
    ].filter((s) => s.length > 0);

    const primarySecIdx = attempt % sections.length;
    const primaryWords = shuffle(sections[primarySecIdx]);
    const otherWords = shuffle(
      sections.filter((_, i) => i !== primarySecIdx).flat()
    );

    const picked = [];
    // Take 2-3 from the rotated primary section, then fill the rest from other sections
    const primaryQuota = Math.min(primaryWords.length, Math.max(2, count - 1));
    picked.push(...primaryWords.slice(0, primaryQuota));
    for (const idx of otherWords) {
      if (picked.length >= count) break;
      picked.push(idx);
    }
    for (const idx of primaryWords.slice(primaryQuota)) {
      if (picked.length >= count) break;
      picked.push(idx);
    }

    return picked.sort((a, b) => a - b);
  };

  /**
   * Generates plausible distractors from the same Article and other Articles of Faith.
   */
  const buildTier1Distractors = (article, expectedWords, perBlankCount = 3) => {
    const excludeNorms = new Set(expectedWords.map(normalizeWord));
    const desiredTotal = expectedWords.length * perBlankCount;

    const sameArticlePool = [
      ...(article.distractorWords || []),
      ...(article.keyWords || [])
    ];
    const crossArticlePool = window.AOF_WORD_POOL || [];

    const distractors = [];
    const seen = new Set();

    const tryAdd = (word) => {
      const clean = String(word || "").replace(/[^a-zA-Z']/g, "");
      const norm = normalizeWord(clean);
      if (!clean || excludeNorms.has(norm) || seen.has(norm)) return;
      seen.add(norm);
      distractors.push(clean);
    };

    shuffle(sameArticlePool).forEach((w) => {
      if (distractors.length < desiredTotal) tryAdd(w);
    });
    shuffle(crossArticlePool).forEach((w) => {
      if (distractors.length < desiredTotal) tryAdd(w);
    });

    return distractors.slice(0, desiredTotal);
  };

  const pickTargetTokenIndices = (tokens, keyWords, count) => {
    const keySet = new Set(keyWords.map(normalizeWord));
    const candidates = [];
    const seenNormalized = new Set();

    tokens.forEach((tok, idx) => {
      if (!tok.isWord) return;
      const norm = normalizeWord(tok.core);
      if (keySet.has(norm) && !seenNormalized.has(norm)) {
        candidates.push(idx);
        seenNormalized.add(norm);
      }
    });

    const chosen = shuffle(candidates).slice(0, Math.min(count, candidates.length));
    return chosen.sort((a, b) => a - b);
  };

  const buildFirstLetterPeek = (text) => {
    return text
      .split(/\s+/)
      .map((word) => {
        const match = word.match(/^([^a-zA-Z0-9]*)([a-zA-Z0-9])([a-zA-Z0-9'’]*)(.*)$/);
        if (!match) return word;
        const hiddenLen = Math.min(match[3].length, 5);
        return `${match[1]}${match[2]}${"_".repeat(hiddenLen)}${match[4]}`;
      })
      .join(" ");
  };

  const createController = ({
    article,
    tier,
    stageEl,
    instructionEl,
    tierLabelEl,
    progressFillEl,
    feedbackEl,
    primaryBtn,
    secondaryBtn,
    onVictory
  }) => {
    let completed = false;

    const setProgress = (pct) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)));
      progressFillEl.style.width = `${clamped}%`;
    };

    const showFeedback = (type, message) => {
      feedbackEl.className = `lesson-feedback ${type}`;
      feedbackEl.textContent = message;
      feedbackEl.classList.remove("hidden");
    };

    const hideFeedback = () => {
      feedbackEl.classList.add("hidden");
    };

    const markVictory = () => {
      completed = true;
      setProgress(100);
      onVictory(article.id, tier);
    };

    tierLabelEl.textContent = TIER_INFO[tier].label;
    instructionEl.textContent = TIER_INFO[tier].instruction;
    hideFeedback();
    stageEl.innerHTML = "";
    primaryBtn.disabled = false;
    primaryBtn.textContent = "Check Answer";
    secondaryBtn.classList.add("hidden");
    setProgress(0);

    // =====================================================
    // TIER 1: Word Choice (Dynamic 3-4 blanks + rotating sections)
    // =====================================================
    if (tier === 1) {
      const tokens = tokenizeText(article.text);
      const blankCount = tokens.length <= 22 ? 3 : 4;
      const attempt = window.AOF_STORAGE ? window.AOF_STORAGE.getTier1Attempt(article.id) : 0;
      if (window.AOF_STORAGE) {
        window.AOF_STORAGE.incrementTier1Attempt(article.id);
      }
      const blankIndices = pickDynamicTier1Indices(tokens, article.keyWords, blankCount, attempt);

      const slots = blankIndices.map((tokenIdx, slotIdx) => ({
        slotIdx,
        tokenIdx,
        expected: tokens[tokenIdx].core,
        filledChipId: null,
        filledText: ""
      }));

      const correctChoices = slots.map((s, idx) => ({
        id: `c-${idx}`,
        text: s.expected
      }));
      const distractorWords = buildTier1Distractors(
        article,
        slots.map((s) => s.expected),
        3
      );
      const distractorChoices = distractorWords.map((w, idx) => ({
        id: `d-${idx}`,
        text: w
      }));
      const bankChips = shuffle([...correctChoices, ...distractorChoices]);

      let activeSlotIdx = 0;

      const promptBox = document.createElement("div");
      promptBox.className = "scripture-prompt-box";

      const bankBox = document.createElement("div");
      bankBox.className = "choice-bank";

      const renderTier1 = () => {
        promptBox.innerHTML = "";
        const blankMap = new Map(slots.map((s) => [s.tokenIdx, s]));

        tokens.forEach((tok, idx) => {
          const slot = blankMap.get(idx);
          if (!slot) {
            promptBox.appendChild(document.createTextNode(tok.raw + " "));
            return;
          }

          if (tok.lead) {
            promptBox.appendChild(document.createTextNode(tok.lead));
          }

          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "blank-slot";
          if (slot.slotIdx === activeSlotIdx && !completed) {
            btn.classList.add("active-slot");
          }
          if (slot.filledText) {
            btn.classList.add("filled");
            btn.textContent = slot.filledText;
          } else {
            btn.textContent = "______";
          }
          btn.setAttribute("aria-label", `Blank ${slot.slotIdx + 1}`);
          btn.addEventListener("click", () => {
            if (completed) return;
            window.AOF_AUDIO.playTap();
            hideFeedback();
            if (slot.filledText) {
              slot.filledChipId = null;
              slot.filledText = "";
            }
            activeSlotIdx = slot.slotIdx;
            renderTier1();
          });
          promptBox.appendChild(btn);

          if (tok.trail) {
            promptBox.appendChild(document.createTextNode(tok.trail));
          }
          promptBox.appendChild(document.createTextNode(" "));
        });

        const usedIds = new Set(slots.map((s) => s.filledChipId).filter(Boolean));
        bankBox.innerHTML = "";
        bankChips.forEach((chip) => {
          const chipBtn = document.createElement("button");
          chipBtn.type = "button";
          chipBtn.className = "word-chip";
          chipBtn.textContent = chip.text;
          const isUsed = usedIds.has(chip.id);
          if (isUsed) {
            chipBtn.classList.add("used");
            chipBtn.disabled = true;
          }
          chipBtn.addEventListener("click", () => {
            if (completed || isUsed) return;
            window.AOF_AUDIO.playWord(chip.text);
            hideFeedback();
            const targetSlot = slots[activeSlotIdx] || slots.find((s) => !s.filledText);
            if (!targetSlot) return;
            targetSlot.filledChipId = chip.id;
            targetSlot.filledText = chip.text;

            const nextEmpty = slots.find((s) => !s.filledText);
            if (nextEmpty) activeSlotIdx = nextEmpty.slotIdx;
            renderTier1();
          });
          bankBox.appendChild(chipBtn);
        });

        const filledCount = slots.filter((s) => s.filledText).length;
        setProgress((filledCount / slots.length) * 85);
      };

      stageEl.appendChild(promptBox);
      stageEl.appendChild(bankBox);
      renderTier1();

      primaryBtn.onclick = () => {
        if (completed) return;
        const unfilled = slots.some((s) => !s.filledText);
        if (unfilled) {
          window.AOF_AUDIO.playWrong();
          showFeedback("info", "Fill in all the blanks before checking!");
          return;
        }

        const slotButtons = promptBox.querySelectorAll(".blank-slot");
        let allCorrect = true;
        slots.forEach((s, i) => {
          const ok = normalizeWord(s.filledText) === normalizeWord(s.expected);
          if (ok) {
            slotButtons[i].classList.add("correct");
          } else {
            slotButtons[i].classList.add("wrong");
            allCorrect = false;
          }
        });

        if (allCorrect) {
          markVictory();
        } else {
          window.AOF_AUDIO.playWrong();
          showFeedback("error", "Almost! Tap a red word to clear it and try another choice.");
        }
      };
    }

    // =====================================================
    // TIER 2: Tile Order (Phrase chunks + 2 distractors)
    // =====================================================
    else if (tier === 2) {
      const correctChunks = article.chunks;
      const distractors = (article.distractorChunks || []).slice(0, 2);

      const allTiles = shuffle([
        ...correctChunks.map((text, idx) => ({ id: `t-${idx}`, text, isDistractor: false })),
        ...distractors.map((text, idx) => ({ id: `x-${idx}`, text, isDistractor: true }))
      ]);

      const placedIds = [];

      const trayEl = document.createElement("div");
      trayEl.className = "tile-tray";
      trayEl.setAttribute("aria-label", "Your answer tray");

      const bankEl = document.createElement("div");
      bankEl.className = "tile-bank";
      bankEl.setAttribute("aria-label", "Available phrase tiles");

      secondaryBtn.textContent = "Clear Tray";
      secondaryBtn.classList.remove("hidden");
      secondaryBtn.onclick = () => {
        if (completed) return;
        window.AOF_AUDIO.playTap();
        placedIds.length = 0;
        hideFeedback();
        renderTier2();
      };

      const renderTier2 = (validationResults = null) => {
        trayEl.innerHTML = "";
        if (placedIds.length === 0) {
          const placeholder = document.createElement("span");
          placeholder.style.color = "#94a3b8";
          placeholder.style.fontWeight = "700";
          placeholder.textContent = "Tap tiles below in order to build the Article...";
          trayEl.appendChild(placeholder);
        } else {
          placedIds.forEach((id, pos) => {
            const tile = allTiles.find((t) => t.id === id);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "phrase-tile placed";
            if (validationResults) {
              btn.classList.add(validationResults[pos] ? "tile-correct" : "tile-wrong");
            }
            btn.textContent = tile.text;
            btn.addEventListener("click", () => {
              if (completed) return;
              window.AOF_AUDIO.playTap();
              hideFeedback();
              placedIds.splice(pos, 1);
              renderTier2();
            });
            trayEl.appendChild(btn);
          });
        }

        bankEl.innerHTML = "";
        allTiles.forEach((tile) => {
          if (placedIds.includes(tile.id)) return;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "phrase-tile";
          btn.textContent = tile.text;
          btn.addEventListener("click", () => {
            if (completed) return;
            const words = tile.text.split(/\s+/).map((w) => w.replace(/[^a-zA-Z]/g, "")).filter(Boolean);
            const keyMatch = words.find((w) => article.keyWords.some((k) => normalizeWord(k) === normalizeWord(w)));
            window.AOF_AUDIO.playWord(keyMatch || words[0] || "");
            hideFeedback();
            placedIds.push(tile.id);
            renderTier2();
          });
          bankEl.appendChild(btn);
        });

        setProgress((placedIds.length / correctChunks.length) * 85);
      };

      stageEl.appendChild(trayEl);
      stageEl.appendChild(bankEl);
      renderTier2();

      primaryBtn.onclick = () => {
        if (completed) return;
        if (placedIds.length === 0) {
          window.AOF_AUDIO.playWrong();
          showFeedback("info", "Tap the tiles below to place them in order first!");
          return;
        }

        const placedTiles = placedIds.map((id) => allTiles.find((t) => t.id === id));
        const hasDistractor = placedTiles.some((t) => t.isDistractor);
        const validation = placedTiles.map((t, idx) => !t.isDistractor && t.text === correctChunks[idx]);
        const isExact =
          !hasDistractor &&
          placedTiles.length === correctChunks.length &&
          validation.every(Boolean);

        renderTier2(validation);

        if (isExact) {
          markVictory();
        } else {
          window.AOF_AUDIO.playWrong();
          if (hasDistractor) {
            showFeedback("error", "One of your tiles is a trick tile! Tap any red tile to remove it.");
          } else if (placedTiles.length < correctChunks.length) {
            showFeedback("info", "You're missing a tile! Keep adding the remaining phrases.");
          } else {
            showFeedback("error", "Some tiles are out of order. Tap red tiles to move them back!");
          }
        }
      };
    }

    // =====================================================
    // TIER 3: Full Mastery (Word-by-Word Nodes default + Typing toggle)
    // =====================================================
    else if (tier === 3) {
      let mode = "nodes"; // "nodes" | "typing"
      const wordTokens = article.text
        .replace(/—/g, "— ")
        .split(/\s+/)
        .filter(Boolean);
      const expectedNorms = wordTokens.map((w) => normalizeWord(w));
      const allWordNodes = shuffle(
        wordTokens.map((raw, idx) => ({
          id: `wn-${idx}`,
          raw,
          norm: normalizeWord(raw)
        }))
      );
      const placedNodeIds = [];
      let peekVisible = false;

      const modeBar = document.createElement("div");
      modeBar.className = "tier3-mode-bar";
      const modeHint = document.createElement("span");
      modeHint.style.fontWeight = "700";
      modeHint.style.color = "#475569";
      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn-soft btn-small";
      modeBar.appendChild(modeHint);
      modeBar.appendChild(toggleBtn);

      const modeBody = document.createElement("div");
      modeBody.style.display = "flex";
      modeBody.style.flexDirection = "column";
      modeBody.style.gap = "14px";

      stageEl.appendChild(modeBar);
      stageEl.appendChild(modeBody);

      const renderNodesMode = (validation = null) => {
        modeHint.textContent = `Word Nodes (${placedNodeIds.length} / ${wordTokens.length} placed)`;
        toggleBtn.textContent = "⌨️ Switch to Typing";
        modeBody.innerHTML = "";

        const trayEl = document.createElement("div");
        trayEl.className = "tile-tray";
        trayEl.setAttribute("aria-label", "Word order tray");

        if (placedNodeIds.length === 0) {
          const ph = document.createElement("span");
          ph.style.color = "#94a3b8";
          ph.style.fontWeight = "700";
          ph.textContent = "Tap words below in exact order to build the Article...";
          trayEl.appendChild(ph);
        } else {
          placedNodeIds.forEach((id, pos) => {
            const node = allWordNodes.find((n) => n.id === id);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "word-node-tile placed";
            if (validation) {
              btn.classList.add(validation[pos] ? "tile-correct" : "tile-wrong");
            }
            btn.textContent = node.raw;
            btn.addEventListener("click", () => {
              if (completed) return;
              window.AOF_AUDIO.AudioPlayer.playWord(node.raw);
              hideFeedback();
              placedNodeIds.splice(pos, 1);
              renderNodesMode();
            });
            trayEl.appendChild(btn);
          });
        }

        const bankEl = document.createElement("div");
        bankEl.className = "tile-bank";
        bankEl.setAttribute("aria-label", "Word nodes bank");

        allWordNodes.forEach((node) => {
          if (placedNodeIds.includes(node.id)) return;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "word-node-tile";
          btn.textContent = node.raw;
          btn.addEventListener("click", () => {
            if (completed) return;
            window.AOF_AUDIO.AudioPlayer.playWord(node.raw);
            hideFeedback();
            placedNodeIds.push(node.id);
            renderNodesMode();
          });
          bankEl.appendChild(btn);
        });

        modeBody.appendChild(trayEl);
        modeBody.appendChild(bankEl);
        setProgress((placedNodeIds.length / wordTokens.length) * 85);

        secondaryBtn.textContent = "Clear Tray";
        secondaryBtn.classList.remove("hidden");
        secondaryBtn.onclick = () => {
          if (completed) return;
          window.AOF_AUDIO.playTap();
          placedNodeIds.length = 0;
          hideFeedback();
          renderNodesMode();
        };

        primaryBtn.onclick = () => {
          if (completed) return;
          if (placedNodeIds.length === 0) {
            window.AOF_AUDIO.playWrong();
            showFeedback("info", "Tap the word nodes below to build the Article first!");
            return;
          }

          const placedNodes = placedNodeIds.map((id) => allWordNodes.find((n) => n.id === id));
          const results = placedNodes.map((n, idx) => n.norm === expectedNorms[idx]);
          const isExact = placedNodes.length === expectedNorms.length && results.every(Boolean);

          renderNodesMode(results);

          if (isExact) {
            markVictory();
          } else {
            window.AOF_AUDIO.playWrong();
            if (placedNodes.length < expectedNorms.length) {
              showFeedback("info", `Keep going! ${expectedNorms.length - placedNodes.length} word(s) still remaining.`);
            } else {
              showFeedback("error", "Some words are out of order. Tap any red word to move it back!");
            }
          }
        };
      };

      const renderTypingMode = () => {
        const targetWords = normalizeFullText(article.text).split(" ").filter(Boolean);
        modeHint.textContent = "Full Recall Typing Mode";
        toggleBtn.textContent = "🧩 Switch to Word Nodes";
        modeBody.innerHTML = "";
        peekVisible = false;

        const peekBox = document.createElement("div");
        peekBox.className = "recall-peek-box hidden";
        peekBox.textContent = buildFirstLetterPeek(article.text);

        const textarea = document.createElement("textarea");
        textarea.className = "recall-textarea";
        textarea.placeholder = `Type Article of Faith ${article.id} from memory...`;
        textarea.spellcheck = false;

        const metaRow = document.createElement("div");
        metaRow.className = "recall-meta";
        const counterSpan = document.createElement("span");
        counterSpan.textContent = `0 / ${targetWords.length} words`;
        const tipSpan = document.createElement("span");
        tipSpan.textContent = "Capitalization & punctuation are forgiven!";
        metaRow.appendChild(counterSpan);
        metaRow.appendChild(tipSpan);

        textarea.addEventListener("input", () => {
          hideFeedback();
          const typedWords = normalizeFullText(textarea.value).split(" ").filter(Boolean);
          counterSpan.textContent = `${typedWords.length} / ${targetWords.length} words`;
          setProgress(Math.min(90, (typedWords.length / targetWords.length) * 90));
        });

        modeBody.appendChild(peekBox);
        modeBody.appendChild(textarea);
        modeBody.appendChild(metaRow);
        setProgress(0);
        setTimeout(() => textarea.focus(), 60);

        secondaryBtn.textContent = "👀 Peek First Letters";
        secondaryBtn.classList.remove("hidden");
        secondaryBtn.onclick = () => {
          window.AOF_AUDIO.playTap();
          peekVisible = !peekVisible;
          peekBox.classList.toggle("hidden", !peekVisible);
          secondaryBtn.textContent = peekVisible ? "🙈 Hide First Letters" : "👀 Peek First Letters";
        };

        primaryBtn.onclick = () => {
          if (completed) return;
          const userNorm = normalizeFullText(textarea.value);
          const targetNorm = normalizeFullText(article.text);

          if (!userNorm) {
            window.AOF_AUDIO.playWrong();
            showFeedback("info", "Type the Article of Faith in the box above first!");
            return;
          }

          if (userNorm === targetNorm) {
            markVictory();
            return;
          }

          const userWords = userNorm.split(" ");
          let firstDiffIdx = -1;
          const maxLen = Math.max(userWords.length, targetWords.length);
          for (let i = 0; i < maxLen; i++) {
            if (userWords[i] !== targetWords[i]) {
              firstDiffIdx = i;
              break;
            }
          }

          window.AOF_AUDIO.playWrong();
          if (firstDiffIdx >= 0) {
            const gotWord = userWords[firstDiffIdx] || "(missing)";
            const expectedWord = targetWords[firstDiffIdx] || "(extra word)";
            showFeedback(
              "error",
              `So close! Word #${firstDiffIdx + 1}: you wrote "${gotWord}", expected "${expectedWord}".`
            );
          } else {
            showFeedback("error", "Almost there! Double check your words and try again.");
          }
        };
      };

      toggleBtn.onclick = () => {
        if (completed) return;
        window.AOF_AUDIO.playTap();
        hideFeedback();
        mode = mode === "nodes" ? "typing" : "nodes";
        if (mode === "nodes") {
          renderNodesMode();
        } else {
          renderTypingMode();
        }
      };

      renderNodesMode();
    }

    return {
      isCompleted: () => completed
    };
  };

  return {
    TIER_INFO,
    createController
  };
})();
