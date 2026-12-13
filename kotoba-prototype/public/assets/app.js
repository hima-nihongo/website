

const $ = (id) => document.getElementById(id);

let words = [];
let selected = "";
let current = null;
let introduced = [];
let questionCount = 0;

const groups = {
  "清音": "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん",
  "濁音": "がぎぐげござじずぜぞだぢづでどばびぶべぼ",
  "半濁音": "ぱぴぷぺぽ",
  "拗音": "きゃきゅきょしゃしゅしょちゃちゅちょにゃにゅにょひゃひゅひょみゃみゅみょりゃりゅりょぎゃぎゅぎょじゃじゅじょびゃびゅびょぴゃぴゅぴょ"
};

const dialogue = [
  "いっしょに ことばを おぼえよう！",
  "つぎの ことばは なんだろう？",
  "いいね！ そのちょうし！",
  "ひとつずつ おぼえていこうね！",
  "この ことば、しってる？",
  "ゆっくり かくにんしてね！",
  "もうすこし！ がんばろう！",
  "だんだん おぼえてきたね！",
  "あとすこしだよ！",
  "よく がんばったね！"
];

function setHimachanLine(message) {
  const text = $("himachan-dialogue-text");

  if (!text) {
    console.error("ひまちゃんのセリフ欄が見つかりません。");
    return;
  }

  text.textContent = message;
}

function show(id) {
  ["welcome", "picker", "confirm", "lesson"].forEach((name) => {
    $(name).classList.toggle("hidden", name !== id);
  });
}

function shuffle(array) {
  return [...array].sort(() => Math.random() - 0.5);
}

function buildPicker() {
  const container = $("kana-groups");
  container.replaceChildren();

  Object.entries(groups).forEach(([group, kana]) => {
    const section = document.createElement("div");
    section.className = "kana-group";

    const heading = document.createElement("h3");
    heading.textContent = group;
    section.append(heading);

    const grid = document.createElement("div");
    grid.className = "kana-grid";

    [...kana].forEach((char) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = char;

      button.addEventListener("click", () => {
        selected = char;

        const image = $("himachan-confirm-image");

        if (image) {
          image.src = "https://hima-nihongo.com/image/hima.jpeg";
        }

        $("selected-kana").textContent = char;
        show("confirm");
      });

      grid.append(button);
    });

    section.append(grid);
    container.append(section);
  });
}

async function loadWords() {
  try {
    const response = await fetch("assets/seed-words.json");

    if (!response.ok) {
      throw new Error("単語データを読み込めませんでした。");
    }

    words = await response.json();
  } catch (error) {
    console.error(error);
    words = [];
  }
}

function startLesson() {
  introduced = [];
  current = null;
  questionCount = 0;

  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  show("lesson");
  setHimachanLine("いっしょに ことばを おぼえよう！");

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const start = document.createElement("button");
  start.type = "button";
  start.className = "primary";
  start.textContent = "はじめる";
  start.addEventListener("click", nextWord);

  actions.append(start);
}

function showThanksScreen() {
  setHimachanLine("ありがとうございました！謝謝！");
  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const home = document.createElement("button");
  home.type = "button";
  home.className = "primary";
  home.textContent = "返回首頁";

  home.addEventListener("click", () => {
    selected = "";
    introduced = [];
    current = null;
    questionCount = 0;
    show("welcome");
  });

  actions.append(home);
}

function finish(message) {
  setHimachanLine(message);
  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const repeat = document.createElement("button");
  repeat.type = "button";
  repeat.className = "primary";
  repeat.textContent = "再學一次";
  repeat.addEventListener("click", startLesson);

  const change = document.createElement("button");
  change.type = "button";
  change.className = "secondary";
  change.textContent = "選擇其他假名";

  change.addEventListener("click", () => {
    selected = "";
    buildPicker();
    show("picker");
  });

  const end = document.createElement("button");
  end.type = "button";
  end.className = "secondary";
  end.textContent = "結束學習";
  end.addEventListener("click", showThanksScreen);

  actions.append(repeat, change, end);
}

function nextWord() {
  if (questionCount >= 10) {
    finish("もう、おわり！（結束了）");
    return;
  }

  const candidates = words.filter((word) => {
    const key = `${word.reading}|${word.written}`;

    return (
      word.initial === selected &&
      !introduced.includes(key)
    );
  });

  if (candidates.length === 0) {
    finish("這個假名的單字就到這裡囉！");
    return;
  }

  current = shuffle(candidates)[0];

  const key = `${current.reading}|${current.written}`;
  introduced.push(key);
  questionCount++;

  $("word-reading").textContent = current.reading;
  $("word-written").textContent = current.written;
  $("word-meaning").textContent = current.meaning || "";

  $("word-card").classList.remove("hidden");
  $("counter").textContent = `${questionCount} / 10`;

  setHimachanLine(
    dialogue[(questionCount - 1) % dialogue.length]
  );

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const next = document.createElement("button");
  next.type = "button";
  next.className = "primary";
  next.textContent = questionCount >= 10
    ? "おわる"
    : "つぎのことば";

  next.addEventListener("click", nextWord);

  actions.append(next);
}

async function initialize() {
  await loadWords();

  $("start-button").addEventListener("click", () => {
    buildPicker();
    show("picker");
  });

  $("back-button").addEventListener("click", () => {
    show("welcome");
  });

  $("confirm-button").addEventListener("click", startLesson);

  $("cancel-button").addEventListener("click", () => {
    show("picker");
  });

  $("end-button").addEventListener("click", showThanksScreen);

  show("welcome");
}

initialize();


