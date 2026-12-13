
const $ = id => document.getElementById(id);

// =====================================
// ひまちゃん画像・セリフ
// =====================================

const HIMACHAN_IMAGE = "https://hima-nihongo.com/image/hima.jpeg";

function setHimachanLine(message) {

  const image = $("himachan-dialogue-image");
  const text = $("himachan-dialogue-text");

  if (!image || !text) {
    console.error("ひまちゃんの画像またはセリフ欄が見つかりません。");
    return;
  }

  text.textContent = message;
}

// =====================================
// かなグループ
// =====================================

const groups = {
  "清音": [..."あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"],

  "濁音": [..."がぎぐげござじずぜぞだぢづでどばびぶべぼ"],

  "半濁音": [..."ぱぴぷぺぽ"],

  "拗音": [
    "きゃ","きゅ","きょ","しゃ","しゅ","しょ",
    "ちゃ","ちゅ","ちょ","にゃ","にゅ","にょ",
    "ひゃ","ひゅ","ひょ","みゃ","みゅ","みょ",
    "りゃ","りゅ","りょ","ぎゃ","ぎゅ","ぎょ",
    "じゃ","じゅ","じょ","びゃ","びゅ","びょ",
    "ぴゃ","ぴゅ","ぴょ"
  ]
};

// =====================================
// 学習データ
// =====================================

let words = [];
let selected = "";
let introduced = [];
let current = null;
let dataLoaded = false;

// =====================================
// 単語データの確認
// =====================================

function validateWords(data) {

  if (!Array.isArray(data)) {
    throw new Error("単語データが配列ではありません。");
  }

  if (data.length === 0) {
    throw new Error("単語データが空です。");
  }

  const valid = data.every(word =>
    word &&
    typeof word.reading === "string" &&
    typeof word.written === "string" &&
    typeof word.meaning === "string" &&
    typeof word.initial === "string"
  );

  if (!valid) {
    throw new Error("単語データの項目に不備があります。");
  }

  return data;
}

// =====================================
// 単語データの読み込み
// =====================================

async function loadWords() {

  const sources = [
    "api/words",
    "assets/seed-words.json"
  ];

  const errors = [];

  for (const source of sources) {

    try {

      const response = await fetch(source, {
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();

      words = validateWords(data);

      dataLoaded = true;

      console.log(
        `単語データ読み込み成功: ${source}`,
        words.length,
        "件"
      );

      return true;

    } catch (error) {

      console.error(
        `読み込み失敗: ${source}`,
        error
      );

      errors.push(`${source}: ${error.message}`);
    }
  }

  dataLoaded = false;

  const message =
    "単語データを読み込めませんでした。\n" +
    errors.join("\n");

  console.error(message);

  setHimachanLine("単語データを読み込めませんでした。");

  return false;
}

// =====================================
// 画面切り替え
// =====================================

function show(section) {

  ["welcome", "picker", "lesson"].forEach(id => {

    const element = $(id);

    if (element) {
      element.classList.toggle(
        "hidden",
        id !== section
      );
    }

  });
}

// =====================================
// かな選択画面の作成
// =====================================

function buildPicker() {

  const root = $("kana-groups");

  root.replaceChildren();

  Object.entries(groups).forEach(([name, letters]) => {

    const section = document.createElement("div");
    section.className = "kana-group";

    const heading = document.createElement("h3");
    heading.textContent = name;

    const grid = document.createElement("div");
    grid.className = "kana-grid";

    letters.forEach(letter => {

      const item = document.createElement("div");
      item.className = "kana-item";

      const button = document.createElement("button");

      button.type = "button";
      button.className = "kana";
      button.textContent = letter;

      button.addEventListener("click", () => {
        choose(letter, item);
      });

      item.append(button);
      grid.append(item);

    });

    section.append(heading, grid);
    root.append(section);

  });
}

// =====================================
// かなを選択
// =====================================

function choose(letter, item) {

  selected = letter;

  document.querySelectorAll(".kana-confirm").forEach(el => {
    el.remove();
  });

  const confirmArea = document.createElement("div");
  confirmArea.className = "kana-confirm";

  const message = document.createElement("div");

  message.style.display = "flex";
  message.style.alignItems = "center";
  message.style.gap = "12px";

  const pickerImage = $("picker").querySelector("img");

  if (pickerImage) {
    const image = pickerImage.cloneNode(true);
    image.width = 55;
    image.style.width = "55px";
    image.style.height = "auto";
    image.style.flexShrink = "0";
    message.append(image);
  }

  const messageText = document.createElement("span");

  messageText.textContent =
    `「${letter}」ではじまるにほんごだね！「${letter}」開始的日文對嗎？`;

  message.append(messageText);

  const buttons = document.createElement("div");
  buttons.className = "confirm-buttons";

  const yes = document.createElement("button");

  yes.type = "button";
  yes.className = "primary";
  yes.textContent = "是";

  yes.addEventListener("click", startLesson);

  const no = document.createElement("button");

  no.type = "button";
  no.className = "secondary";
  no.textContent = "不是";

  no.addEventListener("click", () => {

    confirmArea.remove();
    selected = "";

  });

  buttons.append(yes, no);

  confirmArea.append(message, buttons);

  const groupSection = item.closest(".kana-group");

  groupSection.append(confirmArea);

}

// =====================================
// 学習開始
// =====================================

function startLesson() {

  if (!dataLoaded) {
    setHimachanLine("単語データがまだ読み込まれていません。");
    return;
  }

  if (!selected) {
    return;
  }

  introduced = [];

  current = null;

  show("lesson");

  setHimachanLine(`「${selected}」ではじまるにほんご～開始！`);

  $("word-card").classList.add("hidden");

  $("counter").textContent = "";

  const actions = $("lesson-actions");

  actions.replaceChildren();

  const start = document.createElement("button");

  start.type = "button";
  start.className = "primary";
  start.textContent = "スタート！開始！";

  start.addEventListener("click", nextWord);

  actions.append(start);

}

// =====================================
// 最初の画面からかな選択画面へ
// =====================================

$("hello").addEventListener("click", () => {

  if (!dataLoaded) {

    setHimachanLine("単語データを読み込めませんでした。");

    return;
  }

  buildPicker();

  show("picker");

});

// =====================================
// ありがとうございました画面
// =====================================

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

    show("welcome");

  });

  actions.append(home);

}

// =====================================
// 学習終了後の選択肢
// =====================================

function showCompletionChoices() {

  const actions = $("lesson-actions");

  actions.replaceChildren();

  const message = document.createElement("p");

  message.textContent = "接下來想做什麼呢？";

  actions.append(message);

  // もう一度学ぶ
  const repeat = document.createElement("button");

  repeat.type = "button";
  repeat.className = "primary";
  repeat.textContent = "再學一次";

  repeat.addEventListener("click", () => {
    startLesson();
  });

  // 他の頭文字
  const change = document.createElement("button");

  change.type = "button";
  change.className = "secondary";
  change.textContent = "選擇其他假名";

  change.addEventListener("click", () => {

    selected = "";

    buildPicker();

    show("picker");

  });

  // 終わる
  const end = document.createElement("button");

  end.type = "button";
  end.className = "secondary";
  end.textContent = "結束學習";

  end.addEventListener("click", showThanksScreen);

  actions.append(repeat, change, end);

}

// =====================================
// 終了処理
// =====================================

function finish(message) {

  setHimachanLine(message);

  $("word-card").classList.add("hidden");

  $("counter").textContent = "";

  showCompletionChoices();

}

// =====================================
// 次の単語を表示
// =====================================

function nextWord() {

  if (introduced.length >= 10) {

    finish("もう、おわり(結束)");

    return;
  }

  const candidates = words.filter(word =>

    word.initial === selected &&

    !introduced.includes(
      `${word.reading}|${word.written}`
    )

  );

  if (!candidates.length) {

    finish(
      introduced.length
        ? "這個假名的單字就到這裡囉！"
        : `「${selected}」ではじまることばは、しらないよ。（不知道～）`
    );

    return;
  }

  current = candidates[
    Math.floor(Math.random() * candidates.length)
  ];

  introduced.push(
    `${current.reading}|${current.written}`
  );

  const dialogues = [
    "うーん……",
    "えーと……",
    "あとは……",
    "うーん……",
    "えーと……",
    "あとは……",
    "うーん……",
    "あとは……",
    "えーと……",
    "うーん……"
  ];

  setHimachanLine(dialogues[introduced.length - 1]);

  $("reading").textContent = current.reading;

  $("written").textContent = current.written;

  $("meaning").textContent = current.meaning;

  $("word-card").classList.remove("hidden");

  $("counter").textContent =
    `${introduced.length} / 10`;

  const actions = $("lesson-actions");

  actions.replaceChildren();

  const more = document.createElement("button");

  more.type = "button";
  more.className = "primary";
  more.textContent = "繼續(つづける)";

  more.addEventListener("click", nextWord);

  const end = document.createElement("button");

  end.type = "button";
  end.className = "secondary";
  end.textContent = "結束(おわる)";

  end.addEventListener("click", () => {

    finish("ありがとうございました！謝謝！");

  });

  actions.append(more, end);

}

// =====================================
// 起動時の処理
// =====================================

async function initialize() {

  setHimachanLine("単語データを読み込んでいます……");

  const success = await loadWords();

  if (success) {

    setHimachanLine("準備ができました！");

  } else {

    setHimachanLine("単語データの読み込みに失敗しました。");

  }

}

initialize();
