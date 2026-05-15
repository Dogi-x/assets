"use strict";

const app = document.getElementById("app");
const storageKey = "haflat-aljawal-state-v1";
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

const triviaQuestions = [
  {
    question: "أي شيء يبرد أسرع عادة؟",
    choices: ["كوب صغير", "قدر كبير", "حقيبة", "وسادة"],
    answer: "كوب صغير",
  },
  {
    question: "كم ضلعًا للمثلث؟",
    choices: ["٢", "٣", "٤", "٥"],
    answer: "٣",
  },
  {
    question: "أي لون ينتج من مزج الأحمر والأصفر؟",
    choices: ["برتقالي", "أخضر", "أزرق", "بنفسجي"],
    answer: "برتقالي",
  },
  {
    question: "ما الشيء الذي يزيد كلما أخذت منه؟",
    choices: ["الحفرة", "الكوب", "القلم", "المفتاح"],
    answer: "الحفرة",
  },
  {
    question: "أي جهاز يستخدم لقياس الوقت؟",
    choices: ["ساعة", "مقص", "مصفاة", "مطرقة"],
    answer: "ساعة",
  },
  {
    question: "ما الكوكب المعروف بالكوكب الأحمر؟",
    choices: ["المريخ", "الزهرة", "زحل", "عطارد"],
    answer: "المريخ",
  },
];

const actPrompts = [
  "قلد روبوت يحاول يرقص في حفلة.",
  "اشرح طريقة صنع سندويتش بدون استخدام حرف الألف.",
  "مثل إعلانًا حماسيًا لكوب ماء عادي.",
  "غن جملة واحدة كأنك مذيع أخبار.",
  "اعمل تمثالًا ثابتًا لمدة خمس ثواني.",
  "قلد لاعبًا فاز في نهائي عالمي.",
  "اختر لاعبًا آخر وخله يخمن الشيء الذي تمثله بصمت.",
];

const state = {
  phase: "setup",
  players: [],
  maxRounds: 4,
  turn: 0,
  lastChallengeId: "",
  activeChallenge: null,
  lastResult: null,
};

let timers = [];

const challenges = [
  {
    id: "tap",
    title: "سباق اللمس",
    icon: "👆",
    instructions: "عند البداية، اضغط الزر أكبر عدد ممكن خلال ٦ ثواني.",
    start: renderTapChallenge,
  },
  {
    id: "reaction",
    title: "ردة الفعل",
    icon: "⚡",
    instructions: "انتظر حتى تظهر كلمة اضغط الآن، ثم اضغط بأسرع ما تقدر.",
    start: renderReactionChallenge,
  },
  {
    id: "memory",
    title: "ذاكرة الرموز",
    icon: "🧠",
    instructions: "احفظ ترتيب الرموز بسرعة، ثم أجب عن الرمز المطلوب.",
    start: renderMemoryChallenge,
  },
  {
    id: "trivia",
    title: "سؤال سريع",
    icon: "❓",
    instructions: "اختر الإجابة الصحيحة من أربع اختيارات.",
    start: renderTriviaChallenge,
  },
  {
    id: "act",
    title: "تحدي التمثيل",
    icon: "🎭",
    instructions: "نفذ المهمة أمام اللاعبين. المجموعة تقرر هل نجحت أم لا.",
    start: renderActChallenge,
  },
  {
    id: "math",
    title: "حساب خاطف",
    icon: "🧮",
    instructions: "حل المسألة قبل أن يضيع الوقت.",
    start: renderMathChallenge,
  },
  {
    id: "lucky",
    title: "عجلة الحظ",
    icon: "🎡",
    instructions: "اضغط تدوير وشوف المكافأة أو المفاجأة.",
    start: renderLuckyChallenge,
  },
];

loadSavedGame();
render();

function loadSavedGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!saved || !Array.isArray(saved.players)) {
      return;
    }

    state.players = saved.players
      .filter((player) => typeof player.name === "string")
      .slice(0, 8)
      .map((player, index) => ({
        id: player.id || makeId(),
        name: player.name.slice(0, 18),
        score: Number.isFinite(player.score) ? player.score : 0,
        color: player.color || colors[index % colors.length],
      }));
    state.maxRounds = clamp(Number(saved.maxRounds) || 4, 2, 8);
  } catch {
    localStorage.removeItem(storageKey);
  }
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
    return;
  }

  if (state.phase === "intro") {
    renderTurnIntro();
    return;
  }

  if (state.phase === "challenge" && state.activeChallenge) {
    state.activeChallenge.start();
    return;
  }

  if (state.phase === "result") {
    renderResult();
    return;
  }

  if (state.phase === "gameover") {
    renderGameOver();
  }
}

function renderSetup() {
  app.innerHTML = `
    <section class="hero">
      <span class="eyebrow">🎲 لعبة حفلات للجوال</span>
      <div class="stack">
        <h1>حفلة<br />الجوال</h1>
        <p class="lead">
          لعبة محلية تلعبونها على جوال واحد: أسماء اللاعبين، جولات قصيرة،
          تحديات لمس وذاكرة وأسئلة، ثم الفائز بالنقاط.
        </p>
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
          <label for="rounds">عدد الجولات لكل لاعب</label>
          <select id="rounds" class="input">
            ${[2, 3, 4, 5, 6, 7, 8]
              .map((rounds) => `<option value="${rounds}" ${rounds === state.maxRounds ? "selected" : ""}>${formatNumber(rounds)} جولات</option>`)
              .join("")}
          </select>
        </div>

        <ul id="playerList" class="player-list">
          ${state.players.map(renderPlayerChip).join("")}
        </ul>

        <div class="actions">
          <button id="quickPlayers" class="btn ghost" type="button">إضافة لاعبين تجريبيين</button>
          <button id="startGame" class="btn gold" type="button" ${state.players.length < 2 ? "disabled" : ""}>ابدأ اللعبة</button>
        </div>
        <p class="muted">تحتاج لاعبين على الأقل. الأفضل من ٣ إلى ٦ لاعبين.</p>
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
    state.maxRounds = clamp(Number(event.target.value), 2, 8);
    saveSetup();
  });
  document.getElementById("quickPlayers").addEventListener("click", addQuickPlayers);
  document.getElementById("startGame").addEventListener("click", startGame);
  document.getElementById("playerList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-remove-player]");
    if (!button) {
      return;
    }

    removePlayer(button.dataset.removePlayer);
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

  state.players.push({
    id: makeId(),
    name,
    score: 0,
    color: colors[state.players.length % colors.length],
  });
  saveSetup();
  renderSetup();
  document.getElementById("playerName").focus();
}

function addQuickPlayers() {
  if (state.players.length === 0) {
    ["سارة", "فهد", "لينا", "مازن"].forEach((name, index) => {
      state.players.push({
        id: makeId(),
        name,
        score: 0,
        color: colors[index % colors.length],
      });
    });
  } else if (state.players.length < 8) {
    const nextName = `لاعب ${formatNumber(state.players.length + 1)}`;
    state.players.push({
      id: makeId(),
      name: nextName,
      score: 0,
      color: colors[state.players.length % colors.length],
    });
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

  state.players = state.players.map((player) => ({ ...player, score: 0 }));
  state.turn = 0;
  state.lastChallengeId = "";
  state.lastResult = null;
  pickChallenge();
  state.phase = "intro";
  saveSetup();
  render();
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
          <p class="muted">الدور على</p>
          <h2>${escapeHtml(player.name)}</h2>
        </div>
      </div>

      <div class="stack">
        <p class="mini-title">${challenge.icon} ${challenge.title}</p>
        <h3>${challenge.instructions}</h3>
        <p class="lead">مرر الجوال للاعب الحالي، ثم اضغط ابدأ لما يكون جاهز.</p>
      </div>

      <div class="actions">
        <button id="beginChallenge" class="btn primary wide" type="button">ابدأ التحدي</button>
        <button id="showScores" class="btn ghost" type="button">عرض النقاط</button>
      </div>
      ${renderScoreBoard()}
    </section>
  `;

  document.getElementById("beginChallenge").addEventListener("click", () => {
    state.phase = "challenge";
    render();
  });
  document.getElementById("showScores").addEventListener("click", () => {
    document.querySelector(".score-card").scrollIntoView({ behavior: "smooth", block: "center" });
  });
}

function renderTopbar() {
  const round = Math.floor(state.turn / state.players.length) + 1;
  const turnInRound = (state.turn % state.players.length) + 1;

  return `
    <header class="topbar">
      <div class="row split">
        <span class="pill">الجولة ${formatNumber(round)} / ${formatNumber(state.maxRounds)}</span>
        <span class="pill">الدور ${formatNumber(turnInRound)} / ${formatNumber(state.players.length)}</span>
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
            <p class="muted">${challenge.title}</p>
            <h3>${escapeHtml(player.name)}</h3>
          </div>
        </div>
        <button id="quitToSetup" class="btn small ghost" type="button">خروج</button>
      </div>
      <div class="game-zone">${content}</div>
    </section>
  `;

  document.getElementById("quitToSetup").addEventListener("click", () => {
    state.phase = "setup";
    render();
  });
}

function renderTapChallenge() {
  let count = 0;
  const duration = 6000;
  const startedAt = Date.now();

  renderChallengeFrame(`
    <p class="lead">اضغط بأسرع ما يمكن قبل انتهاء الوقت.</p>
    <div class="timer" aria-label="الوقت المتبقي"><span id="timerFill"></span></div>
    <div id="tapCount" class="big-number">${formatNumber(count)}</div>
    <button id="tapPad" class="tap-pad" type="button">اضغط!</button>
  `);

  const tapCount = document.getElementById("tapCount");
  const timerFill = document.getElementById("timerFill");
  document.getElementById("tapPad").addEventListener("click", () => {
    count += 1;
    tapCount.textContent = formatNumber(count);
  });

  const interval = safeInterval(() => {
    const elapsed = Date.now() - startedAt;
    const remaining = Math.max(0, duration - elapsed);
    const progress = Math.round((remaining / duration) * 100);
    timerFill.style.setProperty("--progress", `${progress}%`);

    if (remaining <= 0) {
      const points = count === 0 ? 0 : clamp(Math.floor(count / 4) + 1, 1, 8);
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
    const points = reaction < 300 ? 8 : reaction < 480 ? 6 : reaction < 750 ? 4 : 2;
    completeChallenge(points, `ردة فعلك ${formatNumber(reaction)} مللي ثانية. نقاطك: ${formatNumber(points)}.`);
  });

  const timeout = safeTimeout(() => {
    ready = true;
    readyAt = Date.now();
    button.textContent = "اضغط الآن!";
    button.classList.add("green");
    hint.textContent = "الآن!";
    navigator.vibrate?.(80);
  }, wait);
  timers.push({ type: "timeout", id: timeout });
}

function renderMemoryChallenge() {
  const length = clamp(3 + Math.floor(getRoundNumber() / 2), 3, 6);
  const sequence = Array.from({ length }, () => pick(emojis));
  const targetIndex = randomInt(0, sequence.length - 1);

  renderChallengeFrame(`
    <p class="lead">احفظ الرموز بالترتيب. السؤال سيظهر بعد لحظات.</p>
    <div class="memory-strip" id="memoryStrip">${sequence.join(" ")}</div>
    <div class="timer"><span id="memoryTimer"></span></div>
    <div id="memoryQuestion" class="hidden stack"></div>
  `, "🧠");

  const startedAt = Date.now();
  const duration = 3000;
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
      <div class="choices">
        ${choices.map((choice) => `<button class="choice" type="button" data-answer="${choice}">${choice}</button>`).join("")}
      </div>
    `;
    question.addEventListener("click", (event) => {
      const choice = event.target.closest("[data-answer]");
      if (!choice) {
        return;
      }

      const correct = choice.dataset.answer === sequence[targetIndex];
      markChoice(choice, correct);
      safeTimeout(() => {
        completeChallenge(correct ? 7 : 0, correct ? "إجابة صحيحة! ذاكرتك ممتازة." : `الإجابة الصحيحة كانت ${sequence[targetIndex]}.`);
      }, 450);
    }, { once: true });
  }, duration);
  timers.push({ type: "timeout", id: timeout });
}

function renderTriviaChallenge() {
  const question = pick(triviaQuestions);
  const choices = shuffle(question.choices);

  renderChallengeFrame(`
    <h3>${question.question}</h3>
    <div class="choices">
      ${choices.map((choice) => `<button class="choice" type="button" data-answer="${escapeHtml(choice)}">${escapeHtml(choice)}</button>`).join("")}
    </div>
  `, "❓");

  document.querySelector(".choices").addEventListener("click", (event) => {
    const button = event.target.closest("[data-answer]");
    if (!button) {
      return;
    }

    const correct = button.dataset.answer === question.answer;
    markChoice(button, correct);
    safeTimeout(() => {
      completeChallenge(correct ? 6 : 0, correct ? "صح! أخذت ٦ نقاط." : `الإجابة الصحيحة: ${question.answer}.`);
    }, 450);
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

  document.getElementById("actSuccess").addEventListener("click", () => {
    completeChallenge(5, "الجمهور وافق! حصلت على ٥ نقاط.");
  });
  document.getElementById("actFail").addEventListener("click", () => {
    completeChallenge(0, "ما ضبطت هذه المرة. الدور الجاي يعوض.");
  });

  const interval = safeInterval(() => {
    remaining -= 1;
    document.getElementById("actTimer").textContent = formatNumber(Math.max(remaining, 0));
    if (remaining <= 0) {
      clearSafeInterval(interval);
      navigator.vibrate?.([60, 40, 60]);
    }
  }, 1000);
  timers.push({ type: "interval", id: interval });
}

function renderMathChallenge() {
  const a = randomInt(4, 18);
  const b = randomInt(3, 15);
  const operator = Math.random() > 0.45 ? "+" : "-";
  const answer = operator === "+" ? a + b : a - b;
  const wrongChoices = new Set();
  while (wrongChoices.size < 3) {
    const value = answer + randomInt(-8, 8);
    if (value !== answer) {
      wrongChoices.add(value);
    }
  }

  renderChallengeFrame(`
    <p class="lead">اختر الناتج الصحيح.</p>
    <h2>${formatNumber(a)} ${operator} ${formatNumber(b)} = ؟</h2>
    <div class="choices">
      ${shuffle([answer, ...wrongChoices])
        .map((choice) => `<button class="choice" type="button" data-answer="${choice}">${formatNumber(choice)}</button>`)
        .join("")}
    </div>
  `, "🧮");

  document.querySelector(".choices").addEventListener("click", (event) => {
    const button = event.target.closest("[data-answer]");
    if (!button) {
      return;
    }

    const correct = Number(button.dataset.answer) === answer;
    markChoice(button, correct);
    safeTimeout(() => {
      completeChallenge(correct ? 6 : 0, correct ? "حل سريع وصحيح! +٦ نقاط." : `الناتج الصحيح هو ${formatNumber(answer)}.`);
    }, 450);
  }, { once: true });
}

function renderLuckyChallenge() {
  const outcomes = [
    { label: "+٦ نقاط", message: "حظ قوي! ربحت ٦ نقاط.", apply: () => 6 },
    { label: "+٤ نقاط", message: "هدية لطيفة: ٤ نقاط.", apply: () => 4 },
    { label: "+٢ نقاط", message: "ربحت نقطتين.", apply: () => 2 },
    { label: "-٢ نقاط", message: "العجلة مشاغبة. خسرت نقطتين.", apply: () => -2 },
    {
      label: "مشاركة",
      message: "كل اللاعبين أخذوا نقطة واحدة.",
      apply: () => {
        state.players = state.players.map((player) => ({ ...player, score: player.score + 1 }));
        return 0;
      },
    },
    {
      label: "سرقة",
      message: "أخذت نقطتين من المتصدر إن كان لديه نقاط.",
      apply: () => {
        const current = getCurrentPlayer();
        const leader = [...state.players]
          .filter((player) => player.id !== current.id)
          .sort((a, b) => b.score - a.score)[0];
        if (!leader || leader.score <= 0) {
          return 2;
        }

        leader.score = Math.max(0, leader.score - 2);
        return 2;
      },
    },
  ];

  renderChallengeFrame(`
    <p class="lead">اضغط تدوير مرة واحدة، والنتيجة تطبق فورًا.</p>
    <div id="wheelResult" class="big-number">🎡</div>
    <button id="spinWheel" class="btn gold wide" type="button">تدوير</button>
  `, "🎡");

  document.getElementById("spinWheel").addEventListener("click", (event) => {
    event.currentTarget.disabled = true;
    const result = pick(outcomes);
    const resultEl = document.getElementById("wheelResult");
    let flashes = 0;
    const interval = safeInterval(() => {
      resultEl.textContent = pick(outcomes).label;
      flashes += 1;
      if (flashes >= 10) {
        clearSafeInterval(interval);
        resultEl.textContent = result.label;
        const points = result.apply();
        completeChallenge(points, result.message);
      }
    }, 90);
    timers.push({ type: "interval", id: interval });
  }, { once: true });
}

function completeChallenge(points, message) {
  cleanupTimers();
  const player = getCurrentPlayer();
  player.score = Math.max(0, player.score + points);
  state.lastResult = {
    playerName: player.name,
    points,
    message,
  };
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
        <p class="mini-title">نتيجة الدور</p>
        <h2>${escapeHtml(result.playerName)}</h2>
        <div class="big-number">${result.points >= 0 ? "+" : ""}${formatNumber(result.points)}</div>
        <p class="lead">${escapeHtml(result.message)}</p>
      </div>
      ${renderScoreBoard()}
      <div class="actions">
        <button id="nextTurn" class="btn primary wide" type="button">${isLastTurn() ? "عرض الفائز" : "الدور التالي"}</button>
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
  const winners = getWinners();
  const winnerText = winners.length === 1 ? `الفائز هو ${winners[0].name}` : `تعادل: ${winners.map((winner) => winner.name).join(" و ")}`;
  const topPlayer = winners[0];

  app.innerHTML = `
    <section class="hero">
      <div class="winner">
        ${renderAvatar(topPlayer, state.players.findIndex((player) => player.id === topPlayer.id))}
        <span class="eyebrow">🏆 انتهت اللعبة</span>
        <h2>${escapeHtml(winnerText)}</h2>
        <p class="lead">النقاط النهائية جاهزة. تقدرون تلعبون مرة ثانية بنفس اللاعبين أو تبدأون إعداد جديد.</p>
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
  if (state.turn >= state.players.length * state.maxRounds) {
    state.phase = "gameover";
  } else {
    pickChallenge();
    state.phase = "intro";
  }
  render();
}

function pickChallenge() {
  const available = challenges.filter((challenge) => challenge.id !== state.lastChallengeId);
  const challenge = pick(available.length ? available : challenges);
  state.activeChallenge = challenge;
  state.lastChallengeId = challenge.id;
}

function renderScoreBoard() {
  const sortedPlayers = [...state.players].sort((a, b) => b.score - a.score);
  return `
    <aside class="score-card stack" aria-label="لوحة النقاط">
      <div class="row split">
        <h3>النقاط</h3>
        <span class="pill">${formatNumber(sortedPlayers.length)} لاعبين</span>
      </div>
      <div class="score-board">
        ${sortedPlayers
          .map((player, index) => `
            <div class="score-row">
              <div class="row">
                ${renderAvatar(player, state.players.findIndex((item) => item.id === player.id))}
                <div>
                  <strong>${escapeHtml(player.name)}</strong>
                  <p class="muted">المركز ${formatNumber(index + 1)}</p>
                </div>
              </div>
              <span class="score-points">${formatNumber(player.score)}</span>
            </div>
          `)
          .join("")}
      </div>
    </aside>
  `;
}

function renderAvatar(player, index) {
  const color = player.color || colors[index % colors.length];
  const firstLetter = player.name.trim().charAt(0) || "؟";
  return `
    <span class="avatar" style="background: linear-gradient(135deg, ${color[0]}, ${color[1]});">
      ${escapeHtml(firstLetter)}
    </span>
  `;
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

function isLastTurn() {
  return state.turn + 1 >= state.players.length * state.maxRounds;
}

function getWinners() {
  const highScore = Math.max(...state.players.map((player) => player.score));
  return state.players.filter((player) => player.score === highScore);
}

function markChoice(button, correct) {
  button.classList.add(correct ? "correct" : "wrong");
  document.querySelectorAll(".choice").forEach((choice) => {
    choice.disabled = true;
    if (choice.dataset.answer && choice.dataset.answer === button.dataset.answer) {
      return;
    }
    choice.style.opacity = "0.7";
  });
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
    } else {
      window.clearTimeout(timer.id);
    }
  });
  timers = [];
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
