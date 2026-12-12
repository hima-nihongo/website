
const $ = id => document.getElementById(id);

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

let words = [];
let selected = "";
let introduced = [];
let current = null;

// 単語データの読み込み
async function loadWords() {
  try {
    const response = await fetch("api/words");

    if (!response.ok) {
      throw new Error("API unavailable");
    }

    words = await response.json();

  } catch {
    const response = await fetch("assets/seed-words.json");
    words = await response.json();
  }
}

// 画面切り替え
function show(section) {
  ["welcome", "picker", "lesson"].forEach(id => {
    $(id).classList.toggle("hidden", id !== section);
  });
}

// かな選択画面の作成
function buildPicker() {
  const root = $("kana-groups");
  root.replaceChildren();

  Object.entries(groups).forEach(([name, letters]) => {
    const section = document.createElement("div");
    section.className = "kana-group";

    const heading = document.createElement("h3");
    heading.textContent = name;

    // グループ専用の確認表示エリア
    const confirmArea = document.createElement("div");
    confirmArea.className = "group-confirm hidden";
    confirmArea.id = `confirm-${name}`;

    const message = document.createElement("div");
    message.className = "group-message";

    // 「是」ボタン
    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "primary";
    yes.textContent = "是";

    yes.addEventListener("click", startLesson);

    // 「不是」ボタン
    const no = document.createElement("button");
    no.type = "button";
    no.className = "secondary";
    no.textContent = "不是";

    no.addEventListener("click", () => {
      confirmArea.classList.add("hidden");
      selected = "";
    });

    const buttons = document.createElement("div");
    buttons.className = "confirm-buttons";
    buttons.append(yes, no);

    confirmArea.append(message, buttons);

    const grid = document.createElement("div");
    grid.className = "kana-grid";

    letters.forEach(letter => {
      const button = document.createElement("button");

      button.className = "kana";
      button.type = "button";
      button.textContent = letter;

      button.addEventListener("click", () => choose(letter));

      grid.append(button);
    });

    // 見出し → かなボタン → 確認メッセージとボタン
    section.append(heading, grid, confirmArea);
    root.append(section);
  });
}

// かなを選択
function choose(letter) {
  selected = letter;

  // すべての確認表示を消す
  document.querySelectorAll(".group-confirm").forEach(el => {
    el.classList.add("hidden");
  });

  // 選択した文字が属するグループを探す
  const groupName = Object.keys(groups).find(name =>
    groups[name].includes(letter)
  );

  const confirmArea = $(`confirm-${groupName}`);
  const message = confirmArea.querySelector(".group-message");

  message.textContent =
    `「${letter}」ではじまるにほんごだね！「${letter}」開始的日文對嗎？`;

  confirmArea.classList.remove("hidden");
}

// 学習開始
function startLesson() {
  introduced = [];

  show("lesson");

  $("himachan-line").textContent =
    `「${selected}」ではじまるにほんご～開始！`;

  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const start = document.createElement("button");
  start.className = "primary";
  start.textContent = "スタート！開始！";

  start.addEventListener("click", nextWord);

  actions.append(start);
}

// 最初の画面からかな選択画面へ
$("hello").addEventListener("click", () => {
  buildPicker();
  show("picker");
});

// 終了処理
function finish(message) {
  $("himachan-line").textContent = message;

  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const end = document.createElement("button");
  end.className = "primary";
  end.textContent = "おわる(結束)";

  end.addEventListener("click", () => {
    $("himachan-line").textContent =
      "ありがとうございました！謝謝！";

    window.setTimeout(() => show("welcome"), 700);
  });

  actions.append(end);
}

// 次の単語を表示
function nextWord() {

  // 10個表示したら終了
  if (introduced.length >= 10) {
    finish("もう、おわり(結束了)");
    return;
  }

  // 選択した文字で始まる未出題の単語を抽出
  const candidates = words.filter(word =>
    word.initial === selected &&
    !introduced.includes(`${word.reading}|${word.written}`)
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

  introduced.push(`${current.reading}|${current.written}`);

  $("himachan-line").textContent = "うーん……";

  $("reading").textContent = current.reading;
  $("written").textContent = current.written;
  $("meaning").textContent = current.meaning;

  $("word-card").classList.remove("hidden");

  $("counter").textContent = `${introduced.length} / 10`;

  const actions = $("lesson-actions");
  actions.replaceChildren();

  // 次の単語ボタン
  const more = document.createElement("button");
  more.className = "primary";
  more.textContent = "繼續(つづける)";

  more.addEventListener("click", nextWord);

  // 終了ボタン
  const end = document.createElement("button");
  end.className = "secondary";
  end.textContent = "結束(おわる)";

  end.addEventListener("click", () => {
    finish("ありがとうございました！謝謝！");
  });

  actions.append(more, end);
}

// 起動時に単語データを読み込む
loadWords();
