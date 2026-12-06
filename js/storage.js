/**
 * localStorage persistence for Articles of Faith Quest
 */
window.AOF_STORAGE = (() => {
  const STORAGE_KEY = "aof_quest_save_v1";

  const getLocalDateString = (date = new Date()) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };

  const defaultState = () => ({
    stars: 0,
    tokens: 0,
    mastered: {}, // { [articleId]: [1, 2, 3, 4] }
    tier1Attempts: {}, // { [articleId]: number }
    lastPracticedArticleId: 1,
    streakCount: 0,
    lastActiveDate: null,
    fishBestScore: 0,
    soundEnabled: true
  });

  const load = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed };
    } catch {
      return defaultState();
    }
  };

  const save = (state) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  };

  const updateStreak = (state) => {
    const today = getLocalDateString();
    if (state.lastActiveDate === today) {
      return state;
    }
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    if (state.lastActiveDate === yesterdayStr) {
      state.streakCount = (state.streakCount || 0) + 1;
    } else {
      state.streakCount = 1;
    }
    state.lastActiveDate = today;
    return state;
  };

  /**
   * Records a completed lesson round.
   * Awards 1 Star every time; every 3rd Star awards 1 Stream Token.
   * Returns { state, earnedToken, isNewTier }
   */
  const recordLessonCompletion = (articleId, tier) => {
    const state = load();
    updateStreak(state);

    const key = String(articleId);
    if (!Array.isArray(state.mastered[key])) {
      state.mastered[key] = [];
    }
    const isNewTier = !state.mastered[key].includes(tier);
    if (isNewTier) {
      state.mastered[key].push(tier);
      state.mastered[key].sort((a, b) => a - b);
    }

    state.stars += 1;
    let earnedToken = false;
    if (state.stars % 3 === 0) {
      state.tokens += 1;
      earnedToken = true;
    }

    save(state);
    return { state, earnedToken, isNewTier };
  };

  const spendToken = () => {
    const state = load();
    if (state.tokens < 1) return { ok: false, state };
    state.tokens -= 1;
    save(state);
    return { ok: true, state };
  };

  const updateFishBestScore = (score) => {
    const state = load();
    if (score > (state.fishBestScore || 0)) {
      state.fishBestScore = score;
      save(state);
    }
    return state;
  };

  const setSoundEnabled = (enabled) => {
    const state = load();
    state.soundEnabled = Boolean(enabled);
    save(state);
    return state;
  };

  const setLastPracticedArticle = (articleId) => {
    const state = load();
    state.lastPracticedArticleId = Number(articleId) || 1;
    save(state);
    return state;
  };

  const getTier1Attempt = (articleId) => {
    const state = load();
    return Number((state.tier1Attempts && state.tier1Attempts[String(articleId)]) || 0);
  };

  const incrementTier1Attempt = (articleId) => {
    const state = load();
    if (!state.tier1Attempts) state.tier1Attempts = {};
    const key = String(articleId);
    state.tier1Attempts[key] = (Number(state.tier1Attempts[key]) || 0) + 1;
    save(state);
    return state.tier1Attempts[key];
  };

  const getMasteredTierCount = (state) => {
    let total = 0;
    for (const key of Object.keys(state.mastered || {})) {
      const tiers = (state.mastered[key] || []).filter((t) => t >= 1 && t <= 3);
      total += tiers.length;
    }
    return total;
  };

  return {
    load,
    save,
    recordLessonCompletion,
    spendToken,
    updateFishBestScore,
    setSoundEnabled,
    setLastPracticedArticle,
    getTier1Attempt,
    incrementTier1Attempt,
    getMasteredTierCount
  };
})();
