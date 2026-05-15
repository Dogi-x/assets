"use strict";

const app = document.getElementById("app");
const storageKey = "haflat-aljawal-state-v2";
const legacyStorageKey = "haflat-aljawal-state-v1";
const numberFormat = new Intl.NumberFormat("ar-SA");

const colors = [
  ["#ffce45", "#ff7ad9"],
  ["#22e6a8", "#2ba7ff"],
  ["#b54dff", "#7b4dff"],
  ["#ff8a45", "#ff5b7f"],
  ["#6ef7ff", "#7b4dff"],
  ["#fff06e", "#22e6a8"],
  ["#ff7ad9", "#b54dff"],
  ["#2ba7ff", "#ffce45"],
];

const emojis = ["🍕", "🎈", "🚀", "⭐", "🎲", "🍩", "👑", "🐱", "⚡", "🎧", "🧃", "🏆"];
const swipeDirections = [
  { key: "up", label: "فوق", icon: "⬆️" },
  { key: "down", label: "تحت", icon: "⬇️" },
  { key: "left", label: "يسار", icon: "⬅️" },
  { key: "right", label: "يمين", icon: "➡️" },
];

const boardSpaces = [
  { type: "start", icon: "🏁", title: "البداية" },
  { type: "mini", icon: "🎮", title: "ميني جيم" },
  { type: "coin", icon: "💎", title: "كنز" },
  { type: "hazard", icon: "🌪️", title: "مقلب" },
  { type: "duel", icon: "⚔️", title: "مبارزة" },
  { type: "boost", icon: "🚀", title: "تعزيز" },
  { type: "mini", icon: "🎮", title: "ميني جيم" },
  { type: "star", icon: "🌟", title: "نجمة" },
  { type: "chaos", icon: "🌀", title: "فوضى" },
  { type: "coin", icon: "💎", title: "كنز" },
  { type: "hazard", icon: "🕳️", title: "حفرة" },
  { type: "duel", icon: "⚔️", title: "مبارزة" },
  { type: "mini", icon: "🎮", title: "ميني جيم" },
  { type: "boost", icon: "⚡", title: "تعزيز" },
  { type: "coin", icon: "💎", title: "كنز" },
  { type: "star", icon: "🌟", title: "نجمة" },
];

const triviaQuestions = [
  { question: "أي شيء يبرد أسرع عادة؟", choices: ["كوب صغير", "قدر كبير", "حقيبة", "وسادة"], answer: "كوب صغير" },
  { question: "كم ضلعًا للمثلث؟", choices: ["٢", "٣", "٤", "٥"], answer: "٣" },
  { question: "أي لون ينتج من مزج الأحمر والأصفر؟", choices: ["برتقالي", "أخضر", "أزرق", "بنفسجي"], answer: "برتقالي" },
  { question: "ما الشيء الذي يزيد كلما أخذت منه؟", choices: ["الحفرة", "الكوب", "القلم", "المفتاح"], answer: "الحفرة" },
  { question: "أي جهاز يستخدم لقياس الوقت؟", choices: ["ساعة", "مقص", "مصفاة", "مطرقة"], answer: "ساعة" },
  { question: "ما الكوكب المعروف بالكوكب الأحمر؟", choices: ["المريخ", "الزهرة", "زحل", "عطارد"], answer: "المريخ" },
  { question: "ما الرقم الذي إذا ضربته في نفسه يعطي ٤٩؟", choices: ["٧", "٨", "٩", "٦"], answer: "٧" },
  { question: "أي حاسة نستخدمها لمعرفة الرائحة؟", choices: ["الشم", "السمع", "البصر", "اللمس"], answer: "الشم" },
];

const actPrompts = [
  "قلد روبوت يحاول يرقص في حفلة.",
  "اشرح طريقة صنع سندويتش بدون استخدام حرف الألف.",
  "مثل إعلانًا حماسيًا لكوب ماء عادي.",
  "غن جملة واحدة كأنك مذيع أخبار.",
  "اعمل تمثالًا ثابتًا لمدة خمس ثواني.",
  "قلد لاعبًا فاز في نهائي عالمي.",
  "اختر لاعبًا آخر وخله يخمن الشيء الذي تمثله بصمت.",
  "مثل أنك قائد سفينة وسط عاصفة.",
  "بع للجالسين قلمًا كأنه منتج خارق.",
];

const chaosEvents = [
  {
    title: "قلب الطاولة",
    icon: "🔀",
    run() {
      const sorted = [...state.players].sort((a, b) => a.score - b.score);
      if (sorted.length >= 2) {
        const low = sorted[0];
        const high = sorted[sorted.length - 1];
        const transfer = Math.min(4, high.score);
        high.score -= transfer;
        low.score += transfer;
        return `انتقلت ${formatNumber(transfer)} نقاط من المتصدر إلى آخر لاعب.`;
      }
      return "مرت الفوضى بهدوء.";
    },
  },
  {
    title: "مطر نجوم",
    icon: "🌠",
    run() {
      state.players.forEach((player) => {
        player.score += 1;
      });
      return "كل اللاعبين أخذوا نقطة واحدة.";
    },
  },
  {
    title: "ضريبة المركز الأول",
    icon: "👑",
    run() {
      const leader = getLeaders()[0];
      const loss = Math.min(3, leader.score);
      leader.score -= loss;
      return `${leader.name} خسر ${formatNumber(loss)} نقاط لأنه في الصدارة.`;
    },
  },
];

const state = {
  phase: "setup",
  players: [],
  maxRounds: 5,
  turn: 0,
  lastChallengeId: "",
  activeChallenge: null,
  lastResult: null,
  diceResult: 0,
  boardMessage: null,
  duel: null,
  eventLog: [],
  coinsConverted: false,
};

let timers = [];
let activeAudioContext = null;

const challenges = [
  { id: "swipe", title: "عاصفة السحب", icon: "🌪️", instructions: "اسحب بالاتجاهات المطلوبة قبل انتهاء الوقت.", start: renderSwipeChallenge },
  { id: "rhythm", title: "إيقاع اللمسة", icon: "🎵", instructions: "اضغط عندما تدخل الحلقة في المنطقة الذهبية.", start: renderRhythmChallenge },
  { id: "balance", title: "توازن الجوال", icon: "🧭", instructions: "حافظ على المؤشر في المركز باستخدام الميل أو اللمس.", start: renderBalanceChallenge },
  { id: "tap", title: "سباق اللمس", icon: "👆", instructions: "اضغط بأسرع ما تقدر خلال ٦ ثواني.", start: renderTapChallenge },
  { id: "reaction", title: "ردة الفعل", icon: "⚡", instructions: "انتظر الإشارة ثم اضغط فورًا.", start: renderReactionChallenge },
  { id: "memory", title: "ذاكرة الرموز", icon: "🧠", instructions: "احفظ ترتيب الرموز ثم جاوب.", start: renderMemoryChallenge },
  { id: "trivia", title: "سؤال سريع", icon: "❓", instructions: "اختر الإجابة الصحيحة.", start: renderTriviaChallenge },
  { id: "act", title: "تحدي المسرح", icon: "🎭", instructions: "نفذ المهمة والجمهور يحكم.", start: renderActChallenge },
  { id: "math", title: "حساب خاطف", icon: "🧮", instructions: "حل المسألة بسرعة.", start: renderMathChallenge },
];

loadSavedGame();
render();

function loadSavedGame() {
  const raw = localStorage.getItem(storageKey) || localStorage.getItem(legacyStorageKey);
  if (!raw) {
    return;
  }

  try {
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.players)) {
      return;
    }

    state.players = saved.players
      .filter((player) => typeof player.name === "string")
      .slice(0, 8)
      .map((player, index) => normalizePlayer(player, index));
    state.maxRounds = clamp(Number(saved.maxRounds) || 5, 3, 10);
  } catch {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(legacyStorageKey);
  }
}

function normalizePlayer(player, index) {
  return {
    id: player.id || makeId(),
    name: player.name.slice(0, 18),
    score: Number.isFinite(player.score) ? player.score : 0,
    coins: Number.isFinite(player.coins) ? player.coins : 0,
    stars: Number.isFinite(player.stars) ? player.stars : 0,
    position: Number.isFinite(player.position) ? player.position % boardSpaces.length : 0,
    streak: Number.isFinite(player.streak) ? player.streak : 0,
    color: player.color || colors[index % colors.length],
  };
}

function saveSetup() {
  localStorage.setItem(
    storageKey,
    JSON.stringify({
      players: state.players,
      maxRounds: state.maxRounds,
    }),
  );
}

function render() {
  cleanupTimers();

  if (state.phase === "setup") {
    renderSetup();
  } else if (state.phase === "board") {
    renderBoard();
  } else if (state.phase === "roll") {
    renderDiceRoll();
  } else if (state.phase === "event") {
    renderBoardEvent();
  } else if (state.phase === "intro") {
    renderTurnIntro();
  } else if (state.phase === "challenge" && state.activeChallenge) {
    state.activeChallenge.start();
  } else if (state.phase === "result") {
    renderResult();
  } else if (state.phase === "gameover") {
    renderGameOver();
  }
}

function renderSetup() {
  app.innerHTML = `
    <section class="hero hero-upgraded">
      <span class="eyebrow">🎮 لعبة حفلات جوال قوية</span>
      <div class="stack">
        <h1>جزيرة<br />الحفلة</h1>
        <p class="lead">
          تجربة جوال بنظام خريطة ونرد وأحداث ومواجهات وألعاب مصغرة تعتمد على اللمس والسرعة والذاكرة.
          العبوا على جوال واحد ومرروه بين اللاعبين.
        </p>
      </div>

      <div class="feature-grid" aria-label="مميزات اللعبة">
        <span>🗺️ خريطة تقدم</span>
        <span>🎲 نرد وحظ</span>
        <span>⚔️ مبارزات</span>
        <span>📳 اهتزاز ومؤثرات</span>
      </div>

      <section class="panel stack" aria-label="إعداد اللعبة">
        <div class="field">
          <label for="playerName">اسم اللاعب</label>
          <div class="row">
            <input id="playerName" class="input" maxlength="18" placeholder="مثال: سارة" autocomplete="off" />
            <button id="addPlayer" class="btn small primary" type="button">إضافة</button>
          </div>
        </div>

        <div class="field">
          <label for="rounds">طول المباراة</label>
          <select id="rounds" class="input">
            ${[3, 4, 5, 6, 7, 8, 9, 10]
              .map((rounds) => `<option value="${rounds}" ${rounds === state.maxRounds ? "selected" : ""}>${formatNumber(rounds)} أدوار لكل لاعب</option>`)
              .join("")}
          </select>
        </div>

        <ul id="playerList" class="player-list">
          ${state.players.map(renderPlayerChip).join("")}
        </ul>

        <div class="actions">
          <button id="quickPlayers" class="btn ghost" type="button">فريق جاهز</button>
          <button id="startGame" class="btn gold" type="button" ${state.players.length < 2 ? "disabled" : ""}>ابدأ المغامرة</button>
        </div>
        <p class="muted">تحتاج لاعبين على الأقل. اللعبة مصممة لجلسة ٢ إلى ٨ لاعبين على نفس الجوال.</p>
      </section>
    </section>
  `;

  document.getElementById("addPlayer").addEventListener("click", addPlayerFromInput);
  document.getElementById("playerName").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      addPlayerFromInput();
    }
  });
  document.getElementById("rounds").addEventListener("change", (event) => {
    state.maxRounds = clamp(Number(event.target.value), 3, 10);
    saveSetup();
  });
  document.getElementById("quickPlayers").addEventListener("click", addQuickPlayers);
  document.getElementById("startGame").addEventListener("click", startGame);
  document.getElementById("playerList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-player]");
    if (button) {
      removePlayer(button.dataset.removePlayer);
    }
  });
}

function renderPlayerChip(player, index) {
  return `
    <li class="player-chip">
      <div class="row">
        ${renderAvatar(player, index)}
        <strong>${escapeHtml(player.name)}</strong>
      </div>
      <button class="btn small danger" type="button" data-remove-player="${player.id}" aria-label="حذف ${escapeHtml(player.name)}">حذف</button>
    </li>
  `;
}

function addPlayerFromInput() {
  const input = document.getElementById("playerName");
  const name = input.value.trim();
  if (!name || state.players.length >= 8) {
    input.focus();
    return;
  }

  state.players.push(normalizePlayer({ id: makeId(), name, color: colors[state.players.length % colors.length] }, state.players.length));
  saveSetup();
  renderSetup();
  document.getElementById("playerName").focus();
}

function addQuickPlayers() {
  const sample = ["سارة", "فهد", "لينا", "مازن"];
  if (state.players.length === 0) {
    sample.forEach((name, index) => state.players.push(normalizePlayer({ id: makeId(), name, color: colors[index % colors.length] }, index)));
  } else if (state.players.length < 8) {
    state.players.push(normalizePlayer({ id: makeId(), name: `لاعب ${formatNumber(state.players.length + 1)}` }, state.players.length));
  }
  saveSetup();
  renderSetup();
}

function removePlayer(playerId) {
  state.players = state.players.filter((player) => player.id !== playerId);
  saveSetup();
  renderSetup();
}

function startGame() {
  if (state.players.length < 2) {
    return;
  }

  state.players = state.players.map((player, index) => ({
    ...normalizePlayer(player, index),
    score: 0,
    coins: 3,
    stars: 0,
    position: 0,
    streak: 0,
  }));
  state.turn = 0;
  state.lastChallengeId = "";
  state.activeChallenge = null;
  state.lastResult = null;
  state.diceResult = 0;
  state.boardMessage = null;
  state.duel = null;
  state.eventLog = ["انطلقت المغامرة من بوابة الجزيرة."];
  state.coinsConverted = false;
  state.phase = "board";
  saveSetup();
  render();
}

function renderBoard() {
  const player = getCurrentPlayer();
  app.innerHTML = `
    ${renderTopbar()}
    <section class="board-shell stack">
      <div class="spotlight-card">
        <div class="row split">
          <div class="player-turn">
            ${renderAvatar(player, getCurrentPlayerIndex())}
            <div>
              <p class="muted">الدور الحالي</p>
              <h2>${escapeHtml(player.name)}</h2>
            </div>
          </div>
          <button id="openMenu" class="btn small ghost" type="button">القائمة</button>
        </div>
        <div class="stats-strip">
          <span>🏆 ${formatNumber(player.score)} نقاط</span>
          <span>💎 ${formatNumber(player.coins)} جواهر</span>
          <span>🌟 ${formatNumber(player.stars)} نجوم</span>
        </div>
      </div>

      <div class="island-map" aria-label="خريطة الجزيرة">
        ${boardSpaces.map((space, index) => renderMapSpace(space, index)).join("")}
      </div>

      <div class="actions">
        <button id="rollDice" class="btn gold wide" type="button">🎲 ارمي النرد</button>
      </div>

      ${renderEventLog()}
      ${renderScoreBoard()}
    </section>
  `;

  document.getElementById("rollDice").addEventListener("click", () => {
    state.phase = "roll";
    render();
  });
  document.getElementById("openMenu").addEventListener("click", renderPauseMenu);
}

function renderMapSpace(space, index) {
  const playersHere = state.players.filter((player) => player.position === index);
  return `
    <div class="map-space ${space.type}" data-current="${playersHere.some((player) => player.id === getCurrentPlayer().id)}">
      <span class="space-number">${formatNumber(index + 1)}</span>
      <strong>${space.icon}</strong>
      <small>${space.title}</small>
      <div class="map-tokens">
        ${playersHere.map((player) => `<span title="${escapeHtml(player.name)}" style="background: linear-gradient(135deg, ${player.color[0]}, ${player.color[1]});"></span>`).join("")}
      </div>
    </div>
  `;
}

function renderDiceRoll() {
  const player = getCurrentPlayer();
  app.innerHTML = `
    ${renderTopbar()}
    <section class="challenge-card dice-stage" data-icon="🎲">
      <div class="player-turn">
        ${renderAvatar(player, getCurrentPlayerIndex())}
        <div>
          <p class="muted">نرد الجزيرة</p>
          <h2>${escapeHtml(player.name)}</h2>
        </div>
      </div>
      <div id="diceFace" class="dice-face">؟</div>
      <p id="diceHint" class="lead">النرد يحدد خطوتك والأحداث اللي بتواجهها.</p>
      <button id="stopDice" class="btn gold wide" type="button">ارم النرد</button>
    </section>
  `;

  const face = document.getElementById("diceFace");
  const button = document.getElementById("stopDice");
  let rolling = false;
  button.addEventListener("click", () => {
    if (rolling) {
      return;
    }
    rolling = true;
    button.disabled = true;
    playTone(220, 0.08);
    const interval = safeInterval(() => {
      face.textContent = formatNumber(randomInt(1, 6));
    }, 80);
    timers.push({ type: "interval", id: interval });

    const timeout = safeTimeout(() => {
      clearSafeInterval(interval);
      state.diceResult = randomInt(1, 6);
      face.textContent = formatNumber(state.diceResult);
      face.classList.add("pop");
      document.getElementById("diceHint").textContent = `تحرك ${formatNumber(state.diceResult)} خانات.`;
      button.disabled = false;
      button.textContent = "تحرك على الخريطة";
      button.addEventListener("click", moveCurrentPlayer, { once: true });
      navigator.vibrate?.([60, 40, 80]);
    }, 1200);
    timers.push({ type: "timeout", id: timeout });
  });
}

function moveCurrentPlayer() {
  const player = getCurrentPlayer();
  const oldPosition = player.position;
  player.position = (player.position + state.diceResult) % boardSpaces.length;
  if (oldPosition + state.diceResult >= boardSpaces.length) {
    player.score += 2;
    player.coins += 1;
    addLog(`${player.name} مر على البداية وأخذ نقطتين وجوهرة.`);
  }
  resolveSpace(boardSpaces[player.position]);
}

function resolveSpace(space) {
  const player = getCurrentPlayer();
  if (space.type === "mini" || space.type === "start") {
    state.boardMessage = {
      title: space.type === "start" ? "بوابة البداية" : "تحدي مصغر",
      icon: space.type === "start" ? "🏁" : "🎮",
      body: space.type === "start" ? "وصلت البداية. خذ نقطة وانطلق لتحدي سريع." : "نزلت على خانة ميني جيم. جهز نفسك.",
      action: "challenge",
      points: space.type === "start" ? 1 : 0,
    };
    if (space.type === "start") {
      player.score += 1;
    }
    pickChallenge();
    state.phase = "event";
    render();
    return;
  }

  if (space.type === "duel") {
    const rival = pickRival();
    state.duel = { rivalId: rival.id, currentScore: 0, rivalScore: 0, stage: "current" };
    state.activeChallenge = { id: "duel-tap", title: "مبارزة الضغط", icon: "⚔️", instructions: `مواجهة بين ${player.name} و${rival.name}. كل لاعب له ٥ ثواني.`, start: renderDuelTapChallenge };
    state.boardMessage = { title: "مبارزة!", icon: "⚔️", body: `${player.name} ضد ${rival.name}. الفائز يسرق ٤ نقاط.`, action: "challenge", points: 0 };
    state.phase = "event";
    render();
    return;
  }

  if (space.type === "coin") {
    const coins = randomInt(3, 7);
    player.coins += coins;
    state.boardMessage = { title: "كنز الجواهر", icon: "💎", body: `حصلت على ${formatNumber(coins)} جواهر. كل ٥ جواهر تتحول إلى نجمة في خانة النجوم.`, action: "advance", points: 0 };
  } else if (space.type === "hazard") {
    const loss = Math.min(player.score, randomInt(1, 4));
    player.score -= loss;
    player.streak = 0;
    state.boardMessage = { title: "مقلب الجزيرة", icon: "🌪️", body: `خسرت ${formatNumber(loss)} نقاط.`, action: "advance", points: -loss };
  } else if (space.type === "boost") {
    const bonus = randomInt(2, 5);
    player.score += bonus;
    player.streak += 1;
    state.boardMessage = { title: "تعزيز سريع", icon: "🚀", body: `اندفاع قوي! ربحت ${formatNumber(bonus)} نقاط.`, action: "advance", points: bonus };
  } else if (space.type === "star") {
    if (player.coins >= 5) {
      player.coins -= 5;
      player.stars += 1;
      player.score += 10;
      state.boardMessage = { title: "نجمة الجزيرة", icon: "🌟", body: "دفعت ٥ جواهر وأخذت نجمة تساوي ١٠ نقاط.", action: "advance", points: 10 };
    } else {
      player.score += 3;
      state.boardMessage = { title: "نجمة بعيدة", icon: "🌟", body: "تحتاج ٥ جواهر للنجمة. أخذت ٣ نقاط تعويض.", action: "advance", points: 3 };
    }
  } else if (space.type === "chaos") {
    const event = pick(chaosEvents);
    state.boardMessage = { title: event.title, icon: event.icon, body: event.run(), action: "advance", points: 0 };
  }

  addLog(`${player.name}: ${state.boardMessage.title} - ${state.boardMessage.body}`);
  state.phase = "event";
  saveSetup();
  render();
}

function renderBoardEvent() {
  const message = state.boardMessage;
  app.innerHTML = `
    ${renderTopbar()}
    <section class="challenge-card event-card" data-icon="${message.icon}">
      <span class="eyebrow">${message.icon} حدث الخانة</span>
      <h2>${escapeHtml(message.title)}</h2>
      <p class="lead">${escapeHtml(message.body)}</p>
      ${message.points ? `<div class="big-number">${message.points > 0 ? "+" : ""}${formatNumber(message.points)}</div>` : ""}
      <div class="actions">
        <button id="eventAction" class="btn primary wide" type="button">${message.action === "challenge" ? "ادخل التحدي" : nextTurnLabel()}</button>
      </div>
      ${renderScoreBoard()}
    </section>
  `;

  document.getElementById("eventAction").addEventListener("click", () => {
    if (message.action === "challenge") {
      state.phase = "intro";
    } else {
      advanceTurn();
      return;
    }
    render();
  });
}

function renderTurnIntro() {
  const player = getCurrentPlayer();
  const challenge = state.activeChallenge;
  app.innerHTML = `
    ${renderTopbar()}
    <section class="challenge-card" data-icon="${challenge.icon}">
      <div class="player-turn">
        ${renderAvatar(player, getCurrentPlayerIndex())}
        <div>
          <p class="muted">${state.duel ? "مواجهة خاصة" : "التحدي القادم"}</p>
          <h2>${escapeHtml(challenge.title)}</h2>
        </div>
      </div>

      <div class="stack">
        <p class="mini-title">${challenge.icon} ${challenge.title}</p>
        <h3>${escapeHtml(challenge.instructions)}</h3>
        <p class="lead">مرر الجوال للاعب المطلوب، وارفع الصوت لو تبون إحساس أقوى.</p>
      </div>

      <div class="actions">
        <button id="beginChallenge" class="btn primary wide" type="button">ابدأ الآن</button>
        <button id="backBoard" class="btn ghost" type="button">رجوع للخريطة</button>
      </div>
      ${renderScoreBoard()}
    </section>
  `;

  document.getElementById("beginChallenge").addEventListener("click", () => {
    state.phase = "challenge";
    render();
  });
  document.getElementById("backBoard").addEventListener("click", () => {
    state.phase = "board";
    render();
  });
}

function renderTopbar() {
  const round = Math.floor(state.turn / state.players.length) + 1;
  const turnInRound = (state.turn % state.players.length) + 1;
  return `
    <header class="topbar">
      <div class="row split">
        <span class="pill">الدور ${formatNumber(round)} / ${formatNumber(state.maxRounds)}</span>
        <span class="pill">لاعب ${formatNumber(turnInRound)} / ${formatNumber(state.players.length)}</span>
      </div>
    </header>
  `;
}

function renderChallengeFrame(content, iconOverride) {
  const player = getCurrentPlayer();
  const challenge = state.activeChallenge;
  app.innerHTML = `
    ${renderTopbar()}
    <section class="challenge-card" data-icon="${iconOverride || challenge.icon}">
      <div class="row split">
        <div class="player-turn">
          ${renderAvatar(player, getCurrentPlayerIndex())}
          <div>
            <p class="muted">${escapeHtml(challenge.title)}</p>
            <h3>${escapeHtml(player.name)}</h3>
          </div>
        </div>
        <button id="quitToBoard" class="btn small ghost" type="button">خريطة</button>
      </div>
      <div class="game-zone">${content}</div>
    </section>
  `;

  document.getElementById("quitToBoard").addEventListener("click", () => {
    state.phase = "board";
    render();
  });
}

function renderSwipeChallenge() {
  let score = 0;
  let current = pick(swipeDirections);
  let touchStart = null;
  const duration = 12000;
  const startedAt = Date.now();

  renderChallengeFrame(`
    <p class="lead">اسحب في الاتجاه المطلوب بسرعة. كل إجابة صحيحة ترفع العدّاد.</p>
    <div class="timer"><span id="timerFill"></span></div>
    <div class="swipe-target" id="swipeTarget">${current.icon}<small>${current.label}</small></div>
    <div class="big-number" id="swipeScore">${formatNumber(score)}</div>
  `, "🌪️");

  const target = document.getElementById("swipeTarget");
  const scoreEl = document.getElementById("swipeScore");
  const timerFill = document.getElementById("timerFill");
  target.addEventListener("touchstart", (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  target.addEventListener("touchend", (event) => {
    if (!touchStart) {
      return;
    }
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    if (direction === current.key) {
      score += 1;
      playTone(520, 0.04);
      navigator.vibrate?.(20);
    } else {
      score = Math.max(0, score - 1);
      playTone(140, 0.06);
    }
    scoreEl.textContent = formatNumber(score);
    current = pick(swipeDirections);
    target.innerHTML = `${current.icon}<small>${current.label}</small>`;
    touchStart = null;
  }, { passive: true });

  const interval = safeInterval(() => {
    const remaining = Math.max(0, duration - (Date.now() - startedAt));
    timerFill.style.setProperty("--progress", `${Math.round((remaining / duration) * 100)}%`);
    if (remaining <= 0) {
      const points = clamp(Math.floor(score / 2) + 1, 1, 10);
      completeChallenge(points, `أنهيت ${formatNumber(score)} سحبات صحيحة. مكافأتك ${formatNumber(points)} نقاط.`);
    }
  }, 80);
  timers.push({ type: "interval", id: interval });
}

function renderRhythmChallenge() {
  let hits = 0;
  let attempts = 0;
  const beats = 8;
  const beatMs = 950;
  let beatStart = Date.now();

  renderChallengeFrame(`
    <p class="lead">اضغط عندما تصير الدائرة داخل الحلقة الذهبية. عندك ${formatNumber(beats)} نبضات.</p>
    <div class="rhythm-ring"><span id="pulseDot"></span></div>
    <div class="stats-strip"><span>إصابات: <strong id="hits">${formatNumber(hits)}</strong></span><span>محاولات: <strong id="attempts">${formatNumber(attempts)}</strong></span></div>
    <button id="rhythmTap" class="btn primary wide" type="button">اضغط على الإيقاع</button>
  `, "🎵");

  const pulse = document.getElementById("pulseDot");
  const hitsEl = document.getElementById("hits");
  const attemptsEl = document.getElementById("attempts");
  document.getElementById("rhythmTap").addEventListener("click", () => {
    const offset = Math.abs(((Date.now() - beatStart) % beatMs) - beatMs * 0.72);
    attempts += 1;
    if (offset < 150) {
      hits += 1;
      pulse.classList.add("hit");
      playTone(660, 0.05);
      navigator.vibrate?.(25);
    } else {
      playTone(180, 0.04);
    }
    hitsEl.textContent = formatNumber(hits);
    attemptsEl.textContent = formatNumber(attempts);
    safeTimeout(() => pulse.classList.remove("hit"), 150);
  });

  let beatCount = 0;
  const interval = safeInterval(() => {
    beatStart = Date.now();
    beatCount += 1;
    pulse.classList.remove("pulse");
    void pulse.offsetWidth;
    pulse.classList.add("pulse");
    playTone(330, 0.025);
    if (beatCount >= beats) {
      safeTimeout(() => {
        const points = clamp(hits * 2, 0, 12);
        completeChallenge(points, `ضبطت ${formatNumber(hits)} نبضات من ${formatNumber(beats)}. حصلت على ${formatNumber(points)} نقاط.`);
      }, beatMs);
      clearSafeInterval(interval);
    }
  }, beatMs);
  timers.push({ type: "interval", id: interval });
}

function renderBalanceChallenge() {
  let x = 50;
  let y = 50;
  let stableTicks = 0;
  const duration = 10000;
  const startedAt = Date.now();
  let dragging = false;

  renderChallengeFrame(`
    <p class="lead">خل المؤشر قريب من المركز. إذا ما اشتغل الميل، اسحب المؤشر بإصبعك.</p>
    <div class="timer"><span id="balanceTimer"></span></div>
    <div class="balance-pad" id="balancePad"><span class="center-zone"></span><span id="balanceDot"></span></div>
    <div class="big-number" id="stableScore">٠</div>
  `, "🧭");

  const pad = document.getElementById("balancePad");
  const dot = document.getElementById("balanceDot");
  const scoreEl = document.getElementById("stableScore");
  const timerFill = document.getElementById("balanceTimer");
  const updateDot = () => {
    dot.style.setProperty("--x", `${x}%`);
    dot.style.setProperty("--y", `${y}%`);
  };
  const setFromPointer = (clientX, clientY) => {
    const rect = pad.getBoundingClientRect();
    x = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    y = clamp(((clientY - rect.top) / rect.height) * 100, 0, 100);
    updateDot();
  };

  pad.addEventListener("pointerdown", (event) => {
    dragging = true;
    setFromPointer(event.clientX, event.clientY);
  });
  pad.addEventListener("pointermove", (event) => {
    if (dragging) {
      setFromPointer(event.clientX, event.clientY);
    }
  });
  pad.addEventListener("pointerup", () => {
    dragging = false;
  });

  const motionHandler = (event) => {
    if (dragging) {
      return;
    }
    const gamma = clamp(event.gamma || 0, -25, 25);
    const beta = clamp(event.beta || 0, -25, 25);
    x = clamp(50 + gamma * 1.5, 0, 100);
    y = clamp(50 + beta * 1.5, 0, 100);
    updateDot();
  };
  window.addEventListener("deviceorientation", motionHandler);
  timers.push({ type: "listener", id: () => window.removeEventListener("deviceorientation", motionHandler) });

  updateDot();
  const interval = safeInterval(() => {
    const remaining = Math.max(0, duration - (Date.now() - startedAt));
    timerFill.style.setProperty("--progress", `${Math.round((remaining / duration) * 100)}%`);
    const distance = Math.hypot(x - 50, y - 50);
    if (distance < 16) {
      stableTicks += 1;
    }
    scoreEl.textContent = formatNumber(stableTicks);
    if (remaining <= 0) {
      const points = clamp(Math.floor(stableTicks / 4), 0, 10);
      completeChallenge(points, `ثبت المؤشر ${formatNumber(stableTicks)} لحظة. حصلت على ${formatNumber(points)} نقاط.`);
    }
  }, 180);
  timers.push({ type: "interval", id: interval });
}

function renderTapChallenge() {
  let count = 0;
  const duration = 6000;
  const startedAt = Date.now();

  renderChallengeFrame(`
    <p class="lead">اضغط بأسرع ما يمكن قبل انتهاء الوقت.</p>
    <div class="timer"><span id="timerFill"></span></div>
    <div id="tapCount" class="big-number">${formatNumber(count)}</div>
    <button id="tapPad" class="tap-pad" type="button">اضغط!</button>
  `);

  const tapCount = document.getElementById("tapCount");
  const timerFill = document.getElementById("timerFill");
  document.getElementById("tapPad").addEventListener("click", () => {
    count += 1;
    tapCount.textContent = formatNumber(count);
    if (count % 10 === 0) {
      playTone(480, 0.03);
    }
  });

  const interval = safeInterval(() => {
    const remaining = Math.max(0, duration - (Date.now() - startedAt));
    timerFill.style.setProperty("--progress", `${Math.round((remaining / duration) * 100)}%`);
    if (remaining <= 0) {
      const points = count === 0 ? 0 : clamp(Math.floor(count / 4) + 1, 1, 10);
      completeChallenge(points, `سجلت ${formatNumber(count)} ضغطة وحصلت على ${formatNumber(points)} نقاط.`);
    }
  }, 80);
  timers.push({ type: "interval", id: interval });
}

function renderReactionChallenge() {
  const wait = randomInt(1400, 4200);
  let ready = false;
  let readyAt = 0;

  renderChallengeFrame(`
    <p id="reactionHint" class="lead">انتظر... لا تضغط قبل الإشارة.</p>
    <button id="reactionButton" class="tap-pad" type="button">انتظر</button>
  `, "⚡");

  const button = document.getElementById("reactionButton");
  const hint = document.getElementById("reactionHint");
  button.addEventListener("click", () => {
    if (!ready) {
      completeChallenge(0, "ضغطت بدري! هذه الجولة بدون نقاط.");
      return;
    }
    const reaction = Date.now() - readyAt;
    const points = reaction < 260 ? 10 : reaction < 420 ? 8 : reaction < 650 ? 5 : 3;
    completeChallenge(points, `ردة فعلك ${formatNumber(reaction)} مللي ثانية. نقاطك: ${formatNumber(points)}.`);
  });

  const timeout = safeTimeout(() => {
    ready = true;
    readyAt = Date.now();
    button.textContent = "اضغط الآن!";
    button.classList.add("green");
    hint.textContent = "الآن!";
    playTone(760, 0.08);
    navigator.vibrate?.(80);
  }, wait);
  timers.push({ type: "timeout", id: timeout });
}

function renderMemoryChallenge() {
  const length = clamp(3 + Math.floor(getRoundNumber() / 2), 3, 7);
  const sequence = Array.from({ length }, () => pick(emojis));
  const targetIndex = randomInt(0, sequence.length - 1);

  renderChallengeFrame(`
    <p class="lead">احفظ الرموز بالترتيب. السؤال سيظهر بعد لحظات.</p>
    <div class="memory-strip" id="memoryStrip">${sequence.join(" ")}</div>
    <div class="timer"><span id="memoryTimer"></span></div>
    <div id="memoryQuestion" class="hidden stack"></div>
  `, "🧠");

  const startedAt = Date.now();
  const duration = 3200;
  const timerFill = document.getElementById("memoryTimer");
  const interval = safeInterval(() => {
    const remaining = Math.max(0, duration - (Date.now() - startedAt));
    timerFill.style.setProperty("--progress", `${Math.round((remaining / duration) * 100)}%`);
  }, 80);
  timers.push({ type: "interval", id: interval });

  const timeout = safeTimeout(() => {
    clearSafeInterval(interval);
    document.getElementById("memoryStrip").textContent = "❔ ❔ ❔";
    const choices = shuffle([sequence[targetIndex], ...shuffle(emojis.filter((emoji) => emoji !== sequence[targetIndex])).slice(0, 3)]);
    const question = document.getElementById("memoryQuestion");
    question.classList.remove("hidden");
    question.innerHTML = `
      <h3>ما الرمز رقم ${formatNumber(targetIndex + 1)}؟</h3>
      <div class="choices">${choices.map((choice) => `<button class="choice" type="button" data-answer="${choice}">${choice}</button>`).join("")}</div>
    `;
    question.addEventListener("click", (event) => {
      const choice = event.target.closest("[data-answer]");
      if (!choice) {
        return;
      }
      const correct = choice.dataset.answer === sequence[targetIndex];
      markChoice(choice, correct);
      safeTimeout(() => completeChallenge(correct ? 8 : 0, correct ? "إجابة صحيحة! ذاكرتك ممتازة." : `الإجابة الصحيحة كانت ${sequence[targetIndex]}.`), 450);
    }, { once: true });
  }, duration);
  timers.push({ type: "timeout", id: timeout });
}

function renderTriviaChallenge() {
  const question = pick(triviaQuestions);
  const choices = shuffle(question.choices);

  renderChallengeFrame(`
    <h3>${question.question}</h3>
    <div class="choices">${choices.map((choice) => `<button class="choice" type="button" data-answer="${escapeHtml(choice)}">${escapeHtml(choice)}</button>`).join("")}</div>
  `, "❓");

  document.querySelector(".choices").addEventListener("click", (event) => {
    const button = event.target.closest("[data-answer]");
    if (!button) {
      return;
    }
    const correct = button.dataset.answer === question.answer;
    markChoice(button, correct);
    safeTimeout(() => completeChallenge(correct ? 7 : 0, correct ? "صح! أخذت ٧ نقاط." : `الإجابة الصحيحة: ${question.answer}.`), 450);
  }, { once: true });
}

function renderActChallenge() {
  const prompt = pick(actPrompts);
  let remaining = 25;

  renderChallengeFrame(`
    <p class="muted">مهمة اللاعب</p>
    <h2>${prompt}</h2>
    <div class="big-number" id="actTimer">${formatNumber(remaining)}</div>
    <div class="actions">
      <button id="actSuccess" class="btn green" type="button">نجح</button>
      <button id="actFail" class="btn danger" type="button">لم ينجح</button>
    </div>
    <p class="lead">اللاعبون يصوتون بسرعة بعد ما ينتهي التمثيل.</p>
  `, "🎭");

  document.getElementById("actSuccess").addEventListener("click", () => completeChallenge(6, "الجمهور وافق! حصلت على ٦ نقاط."));
  document.getElementById("actFail").addEventListener("click", () => completeChallenge(0, "ما ضبطت هذه المرة. الدور الجاي يعوض."));

  const interval = safeInterval(() => {
    remaining -= 1;
    document.getElementById("actTimer").textContent = formatNumber(Math.max(remaining, 0));
    if (remaining <= 0) {
      clearSafeInterval(interval);
      navigator.vibrate?.([60, 40, 60]);
      playTone(180, 0.18);
    }
  }, 1000);
  timers.push({ type: "interval", id: interval });
}

function renderMathChallenge() {
  const a = randomInt(6, 24);
  const b = randomInt(3, 18);
  const operator = pick(["+", "-", "×"]);
  const answer = operator === "+" ? a + b : operator === "-" ? a - b : a * b;
  const wrongChoices = new Set();
  while (wrongChoices.size < 3) {
    const value = answer + randomInt(-12, 12);
    if (value !== answer) {
      wrongChoices.add(value);
    }
  }

  renderChallengeFrame(`
    <p class="lead">اختر الناتج الصحيح.</p>
    <h2>${formatNumber(a)} ${operator} ${formatNumber(b)} = ؟</h2>
    <div class="choices">${shuffle([answer, ...wrongChoices]).map((choice) => `<button class="choice" type="button" data-answer="${choice}">${formatNumber(choice)}</button>`).join("")}</div>
  `, "🧮");

  document.querySelector(".choices").addEventListener("click", (event) => {
    const button = event.target.closest("[data-answer]");
    if (!button) {
      return;
    }
    const correct = Number(button.dataset.answer) === answer;
    markChoice(button, correct);
    safeTimeout(() => completeChallenge(correct ? 7 : 0, correct ? "حل سريع وصحيح! +٧ نقاط." : `الناتج الصحيح هو ${formatNumber(answer)}.`), 450);
  }, { once: true });
}

function renderDuelTapChallenge() {
  const current = getCurrentPlayer();
  const rival = getPlayerById(state.duel.rivalId);
  const active = state.duel.stage === "current" ? current : rival;
  let count = 0;
  const duration = 5000;
  const startedAt = Date.now();

  renderChallengeFrame(`
    <p class="lead">${escapeHtml(active.name)} يضغط الآن. بعده اللاعب الثاني بنفس المدة.</p>
    <div class="timer"><span id="duelTimer"></span></div>
    <div id="duelCount" class="big-number">${formatNumber(count)}</div>
    <button id="duelPad" class="tap-pad" type="button">⚔️ اضغط</button>
  `, "⚔️");

  document.querySelector(".player-turn h3").textContent = active.name;
  const counter = document.getElementById("duelCount");
  const timerFill = document.getElementById("duelTimer");
  document.getElementById("duelPad").addEventListener("click", () => {
    count += 1;
    counter.textContent = formatNumber(count);
  });

  const interval = safeInterval(() => {
    const remaining = Math.max(0, duration - (Date.now() - startedAt));
    timerFill.style.setProperty("--progress", `${Math.round((remaining / duration) * 100)}%`);
    if (remaining <= 0) {
      clearSafeInterval(interval);
      if (state.duel.stage === "current") {
        state.duel.currentScore = count;
        state.duel.stage = "rival";
        state.phase = "intro";
        state.activeChallenge.instructions = `${rival.name}، حاول تكسر رقم ${current.name}: ${formatNumber(count)} ضغطة.`;
        render();
      } else {
        state.duel.rivalScore = count;
        finishDuel();
      }
    }
  }, 80);
  timers.push({ type: "interval", id: interval });
}

function finishDuel() {
  const current = getCurrentPlayer();
  const rival = getPlayerById(state.duel.rivalId);
  const currentWins = state.duel.currentScore >= state.duel.rivalScore;
  const winner = currentWins ? current : rival;
  const loser = currentWins ? rival : current;
  const stolen = Math.min(4, loser.score);
  loser.score -= stolen;
  winner.score += stolen + 3;
  addLog(`${winner.name} فاز بالمبارزة ضد ${loser.name}.`);
  state.duel = null;
  state.lastResult = {
    playerName: winner.name,
    points: stolen + 3,
    message: `${winner.name} فاز بالمبارزة وسرق ${formatNumber(stolen)} نقاط مع مكافأة ٣ نقاط.`,
  };
  state.phase = "result";
  saveSetup();
  render();
}

function completeChallenge(points, message) {
  cleanupTimers();
  const player = getCurrentPlayer();
  player.score = Math.max(0, player.score + points);
  player.coins += points >= 6 ? 1 : 0;
  player.streak = points > 0 ? player.streak + 1 : 0;
  if (player.streak > 0 && player.streak % 3 === 0) {
    player.score += 3;
    message += " سلسلة انتصارات! +٣ نقاط إضافية.";
  }
  state.lastResult = { playerName: player.name, points, message };
  addLog(`${player.name}: ${message}`);
  state.phase = "result";
  saveSetup();
  render();
}

function renderResult() {
  const result = state.lastResult;
  app.innerHTML = `
    ${renderTopbar()}
    <section class="challenge-card" data-icon="🏁">
      <div class="result">
        <p class="mini-title">نتيجة التحدي</p>
        <h2>${escapeHtml(result.playerName)}</h2>
        <div class="big-number">${result.points >= 0 ? "+" : ""}${formatNumber(result.points)}</div>
        <p class="lead">${escapeHtml(result.message)}</p>
      </div>
      ${renderScoreBoard()}
      <div class="actions">
        <button id="nextTurn" class="btn primary wide" type="button">${nextTurnLabel()}</button>
        <button id="backSetup" class="btn ghost" type="button">إنهاء والعودة للإعداد</button>
      </div>
    </section>
  `;

  document.getElementById("nextTurn").addEventListener("click", advanceTurn);
  document.getElementById("backSetup").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

function renderGameOver() {
  convertCoinsToScore();
  const winners = getWinners();
  const winnerText = winners.length === 1 ? `ملك الجزيرة: ${winners[0].name}` : `تعادل أسطوري: ${winners.map((winner) => winner.name).join(" و ")}`;
  const topPlayer = winners[0];

  app.innerHTML = `
    <section class="hero victory-screen">
      <div class="winner">
        ${renderAvatar(topPlayer, state.players.findIndex((player) => player.id === topPlayer.id))}
        <span class="eyebrow">🏆 نهاية المغامرة</span>
        <h2>${escapeHtml(winnerText)}</h2>
        <p class="lead">تم تحويل الجواهر المتبقية إلى نقاط إضافية، وهذه هي النتيجة النهائية.</p>
      </div>
      ${renderScoreBoard()}
      <div class="actions">
        <button id="playAgain" class="btn primary" type="button">إعادة بنفس اللاعبين</button>
        <button id="newGame" class="btn ghost" type="button">إعداد جديد</button>
      </div>
    </section>
  `;

  document.getElementById("playAgain").addEventListener("click", startGame);
  document.getElementById("newGame").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

function advanceTurn() {
  state.turn += 1;
  state.diceResult = 0;
  state.boardMessage = null;
  state.activeChallenge = null;
  state.duel = null;
  if (state.turn >= state.players.length * state.maxRounds) {
    state.phase = "gameover";
  } else {
    state.phase = "board";
  }
  saveSetup();
  render();
}

function pickChallenge() {
  const available = challenges.filter((challenge) => challenge.id !== state.lastChallengeId);
  const challenge = pick(available.length ? available : challenges);
  state.activeChallenge = challenge;
  state.lastChallengeId = challenge.id;
}

function renderScoreBoard() {
  const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score || b.stars - a.stars || b.coins - a.coins);
  return `
    <aside class="score-card stack" aria-label="لوحة النقاط">
      <div class="row split">
        <h3>الترتيب</h3>
        <span class="pill">${formatNumber(sortedPlayers.length)} لاعبين</span>
      </div>
      <div class="score-board">
        ${sortedPlayers.map((player, index) => `
          <div class="score-row">
            <div class="row">
              ${renderAvatar(player, state.players.findIndex((item) => item.id === player.id))}
              <div>
                <strong>${escapeHtml(player.name)}</strong>
                <p class="muted">${formatNumber(player.stars)} 🌟 · ${formatNumber(player.coins)} 💎 · خانة ${formatNumber(player.position + 1)}</p>
              </div>
            </div>
            <span class="score-points">${formatNumber(player.score)}</span>
          </div>
        `).join("")}
      </div>
    </aside>
  `;
}

function renderEventLog() {
  return `
    <section class="panel stack">
      <div class="row split">
        <h3>سجل الجزيرة</h3>
        <span class="pill">مباشر</span>
      </div>
      <ul class="event-log">
        ${state.eventLog.slice(-4).reverse().map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
      </ul>
    </section>
  `;
}

function renderPauseMenu() {
  app.insertAdjacentHTML("beforeend", `
    <div class="modal-backdrop" id="pauseModal">
      <section class="panel modal stack">
        <h2>القائمة</h2>
        <button id="resumeGame" class="btn primary" type="button">رجوع للعبة</button>
        <button id="restartGame" class="btn gold" type="button">إعادة المباراة</button>
        <button id="setupGame" class="btn danger" type="button">إنهاء المباراة</button>
      </section>
    </div>
  `);
  document.getElementById("resumeGame").addEventListener("click", () => document.getElementById("pauseModal").remove());
  document.getElementById("restartGame").addEventListener("click", startGame);
  document.getElementById("setupGame").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

function renderAvatar(player, index) {
  const color = player.color || colors[index % colors.length];
  const firstLetter = player.name.trim().charAt(0) || "؟";
  return `<span class="avatar" style="background: linear-gradient(135deg, ${color[0]}, ${color[1]});">${escapeHtml(firstLetter)}</span>`;
}

function markChoice(button, correct) {
  button.classList.add(correct ? "correct" : "wrong");
  document.querySelectorAll(".choice").forEach((choice) => {
    choice.disabled = true;
    if (choice !== button) {
      choice.style.opacity = "0.7";
    }
  });
  playTone(correct ? 620 : 160, 0.06);
  navigator.vibrate?.(correct ? 30 : [35, 25, 35]);
}

function convertCoinsToScore() {
  if (state.coinsConverted) {
    return;
  }
  state.players.forEach((player) => {
    player.score += Math.floor(player.coins / 2);
  });
  state.coinsConverted = true;
}

function getCurrentPlayerIndex() {
  return state.turn % state.players.length;
}

function getCurrentPlayer() {
  return state.players[getCurrentPlayerIndex()];
}

function getRoundNumber() {
  return Math.floor(state.turn / state.players.length) + 1;
}

function getPlayerById(playerId) {
  return state.players.find((player) => player.id === playerId);
}

function pickRival() {
  return pick(state.players.filter((player) => player.id !== getCurrentPlayer().id));
}

function getLeaders() {
  const highScore = Math.max(...state.players.map((player) => player.score));
  return state.players.filter((player) => player.score === highScore);
}

function getWinners() {
  return getLeaders();
}

function nextTurnLabel() {
  return state.turn + 1 >= state.players.length * state.maxRounds ? "عرض الفائز" : "الدور التالي";
}

function addLog(message) {
  state.eventLog.push(message);
  state.eventLog = state.eventLog.slice(-12);
}

function safeTimeout(callback, delay) {
  return window.setTimeout(callback, delay);
}

function safeInterval(callback, delay) {
  return window.setInterval(callback, delay);
}

function clearSafeInterval(id) {
  window.clearInterval(id);
  timers = timers.filter((timer) => timer.id !== id);
}

function cleanupTimers() {
  timers.forEach((timer) => {
    if (timer.type === "interval") {
      window.clearInterval(timer.id);
    } else if (timer.type === "timeout") {
      window.clearTimeout(timer.id);
    } else if (timer.type === "listener") {
      timer.id();
    }
  });
  timers = [];
}

function playTone(frequency, duration) {
  try {
    activeAudioContext = activeAudioContext || new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = activeAudioContext.createOscillator();
    const gain = activeAudioContext.createGain();
    oscillator.frequency.value = frequency;
    oscillator.type = "sine";
    gain.gain.setValueAtTime(0.025, activeAudioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, activeAudioContext.currentTime + duration);
    oscillator.connect(gain).connect(activeAudioContext.destination);
    oscillator.start();
    oscillator.stop(activeAudioContext.currentTime + duration);
  } catch {
    // Audio is optional; gameplay does not depend on it.
  }
}

function pick(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatNumber(value) {
  return numberFormat.format(value);
}

function makeId() {
  return `player-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // The game still works if the browser blocks service workers from local files.
    });
  });
}
