
const $ = id => document.getElementById(id);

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

  $("himachan-line").textContent =
    "単語データを読み込めませんでした。";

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

      // かな1文字ごとの入れ物
      const item = document.createElement("div");

      item.className = "kana-item";

      // かなボタン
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

  // 以前の確認表示をすべて削除
  document.querySelectorAll(".kana-confirm").forEach(el => {
    el.remove();
  });

  // 確認メッセージ
  const confirmArea = document.createElement("div");

  confirmArea.className = "kana-confirm";

  const message = document.createElement("div");

  message.textContent =
    `「${letter}」ではじまるにほんごだね！「${letter}」開始的日文對嗎？`;

  // ボタンをまとめる場所
  const buttons = document.createElement("div");

  buttons.className = "confirm-buttons";

  // 是ボタン
  const yes = document.createElement("button");

  yes.type = "button";
  yes.className = "primary";
  yes.textContent = "是";

  yes.addEventListener("click", startLesson);

  // 不是ボタン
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

  // 選択したかなボタンの直下に表示
  item.append(confirmArea);

}

// =====================================
// 学習開始
// =====================================

function startLesson() {

  if (!dataLoaded) {
    $("himachan-line").textContent =
      "単語データがまだ読み込まれていません。";
    return;
  }

  if (!selected) {
    return;
  }

  introduced = [];

  show("lesson");

  $("himachan-line").textContent =
    `「${selected}」ではじまるにほんご～開始！`;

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

    $("himachan-line").textContent =
      "単語データを読み込めませんでした。";

    return;
  }

  buildPicker();

  show("picker");

});

// =====================================
// 終了処理
// =====================================

function finish(message) {

  $("himachan-line").textContent = message;

  $("word-card").classList.add("hidden");

  $("counter").textContent = "";

  const actions = $("lesson-actions");

  actions.replaceChildren();

  const end = document.createElement("button");

  end.type = "button";
  end.className = "primary";
  end.textContent = "おわる(結束)";

  end.addEventListener("click", () => {

    $("himachan-line").textContent =
      "ありがとうございました！謝謝！";

    window.setTimeout(() => {
      show("welcome");
    }, 700);

  });

  actions.append(end);

}

// =====================================
// 次の単語を表示
// =====================================

function nextWord() {

  // 10個表示したら終了
  if (introduced.length >= 10) {

    finish("もう、おわり(結束了)");

    return;
  }

  // 選択した文字で始まる未出題の単語
  const candidates = words.filter(word =>

    word.initial === selected &&

    !introduced.includes(
      `${word.reading}|${word.written}`
    )

  );

  // 該当する単語がない場合
  if (!candidates.length) {

    finish(
      introduced.length
        ? "もう、おわり（結束了）"
        : `「${selected}」ではじまることばは、しらないよ。（不知道～）`
    );

    return;
  }

  // ランダムに単語を選択
  current = candidates[
    Math.floor(Math.random() * candidates.length)
  ];

  introduced.push(
    `${current.reading}|${current.written}`
  );

  $("himachan-line").textContent = "うーん……";

  $("reading").textContent = current.reading;

  $("written").textContent = current.written;

  $("meaning").textContent = current.meaning;

  $("word-card").classList.remove("hidden");

  $("counter").textContent =
    `${introduced.length} / 10`;

  const actions = $("lesson-actions");

  actions.replaceChildren();

  // 次の単語
  const more = document.createElement("button");

  more.type = "button";
  more.className = "primary";
  more.textContent = "繼續(つづける)";

  more.addEventListener("click", nextWord);

  // 終了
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

  $("himachan-line").textContent =
    "単語データを読み込んでいます……";

  const success = await loadWords();

  if (success) {

    $("himachan-line").textContent =
      "準備ができました！";

  } else {

    $("himachan-line").textContent =
      "単語データの読み込みに失敗しました。";

  }

}

initialize();
