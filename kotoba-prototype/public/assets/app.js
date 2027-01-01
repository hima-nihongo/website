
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
// 日本語の音声再生
// パソコン・iPhone・iPad対応
// =====================================

let japaneseVoice = null;
let voicesReady = false;
let currentUtterance = null;

// 日本語音声を取得
function loadJapaneseVoice() {

  if (!("speechSynthesis" in window)) {
    return;
  }

  try {

    const voices = window.speechSynthesis.getVoices();

    japaneseVoice =
      voices.find(voice => voice.lang.toLowerCase() === "ja-jp") ||
      voices.find(voice => voice.lang.toLowerCase().startsWith("ja")) ||
      null;

    voicesReady = voices.length > 0;

    console.log("日本語音声:", japaneseVoice);
    console.log("音声一覧読み込み状態:", voicesReady);

  } catch (error) {

    console.error("日本語音声の取得に失敗しました:", error);

    japaneseVoice = null;
    voicesReady = false;

  }

}

// 音声一覧の読み込み
if ("speechSynthesis" in window) {

  loadJapaneseVoice();

  // 音声一覧が後から読み込まれた場合にも対応
  if (typeof window.speechSynthesis.addEventListener === "function") {

    window.speechSynthesis.addEventListener(
      "voiceschanged",
      loadJapaneseVoice
    );

  } else {

    window.speechSynthesis.onvoiceschanged = loadJapaneseVoice;

  }

}

// 音声再生を停止
function stopJapaneseSpeech() {

  if (!("speechSynthesis" in window)) {
    return;
  }

  try {

    window.speechSynthesis.cancel();

  } catch (error) {

    console.error("音声停止エラー:", error);

  }

  currentUtterance = null;

}

// 日本語を読み上げる
function speakJapanese(text) {

  if (typeof text !== "string" || !text.trim()) {
    return;
  }

  if (
    !("speechSynthesis" in window) ||
    !("SpeechSynthesisUtterance" in window)
  ) {

    alert("このブラウザでは音声読み上げに対応していません。");

    return;

  }

  const synth = window.speechSynthesis;

  try {

    // 前の音声を停止
    synth.cancel();

    currentUtterance = null;

    // 読み上げる文章を作成
    const utterance = new SpeechSynthesisUtterance(text.trim());

    // 日本語を指定
    utterance.lang = "ja-JP";

    // 音声設定
    utterance.rate = 0.90;
    utterance.pitch = 1.15;
    utterance.volume = 1.0;

    // 再生時にもう一度音声一覧を確認
    loadJapaneseVoice();

    // 日本語音声が取得できている場合だけ指定
    // iPhone・iPadで音声一覧が空の場合はブラウザ標準音声を使用
    if (japaneseVoice) {

      utterance.voice = japaneseVoice;

    }

    // 音声再生開始
    utterance.onstart = function() {

      console.log("音声再生開始:", text);

    };

    // 音声再生終了
    utterance.onend = function() {

      if (currentUtterance === utterance) {
        currentUtterance = null;
      }

    };

    // 音声再生エラー
    utterance.onerror = function(event) {

      console.error("音声再生エラー:", event.error);

      if (currentUtterance === utterance) {
        currentUtterance = null;
      }

    };

    currentUtterance = utterance;

    // iPhone・iPadで一時停止状態になっている場合に備える
    synth.resume();

    // 音声再生
    // ボタンを押した操作の中で直接実行する
    synth.speak(utterance);

  } catch (error) {

    currentUtterance = null;

    console.error("音声再生処理に失敗しました:", error);

  }

}

// =====================================
// 学習画面・まとめ画面の音声ボタン
// =====================================

// 学習中の単語
// document側でクリックを受け取るため、
// ボタンが後から表示された場合にも対応できる

document.addEventListener("click", event => {

  const audioButton = event.target.closest("#play-audio");

  if (!audioButton) {
    return;
  }

  event.preventDefault();

  if (current && current.reading) {

    speakJapanese(current.reading);

  } else {

    console.warn("読み上げる単語が設定されていません。");

  }

});

// =====================================
// かなグループ
// =====================================

const groups = {

  "清音": [
    ..."あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"
  ],

  "濁音": [
    ..."がぎぐげござじずぜぞだぢづでどばびぶべぼ"
  ],

  "半濁音": [
    ..."ぱぴぷぺぽ"
  ],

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
let introducedWords = [];
let current = null;
let dataLoaded = false;

// =====================================
// タイマー
// =====================================

const LESSON_TIME = 60;

let remainingSeconds = LESSON_TIME;
let timerInterval = null;
let timerEndAt = null;

// タイマー停止
function stopTimer() {

  if (timerInterval !== null) {

    clearInterval(timerInterval);
    timerInterval = null;

  }

  timerEndAt = null;

}

// 残り時間と単語数の表示
function updateCounter() {

  const minutes = Math.floor(remainingSeconds / 60);

  const seconds = String(
    remainingSeconds % 60
  ).padStart(2, "0");

  const display =
    `剩餘時間 ${minutes}:${seconds} / 1:00` +
    `　｜　目前第 ${introducedWords.length} 個單字`;

  $("counter").textContent = display;

}

// タイマー開始
function startTimer() {

  stopTimer();

  remainingSeconds = LESSON_TIME;

  timerEndAt = Date.now() + LESSON_TIME * 1000;

  updateCounter();

  timerInterval = setInterval(() => {

    const remaining = Math.max(
      0,
      Math.ceil((timerEndAt - Date.now()) / 1000)
    );

    remainingSeconds = remaining;

    updateCounter();

    if (remainingSeconds <= 0) {

      stopTimer();

      finish("もう、おわり(結束)");

    }

  }, 200);

}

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

      console.error(`読み込み失敗: ${source}`, error);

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

        choose(letter);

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

function choose(letter) {

  selected = letter;

  startLesson();

}

// =====================================
// 学習開始画面
// =====================================

function startLesson() {

  stopTimer();

  // 再生中の音声を停止
  stopJapaneseSpeech();

  if (!dataLoaded) {

    setHimachanLine("単語データがまだ読み込まれていません。");

    return;

  }

  if (!selected) {
    return;
  }

  introduced = [];

  introducedWords = [];

  current = null;

  remainingSeconds = LESSON_TIME;

  show("lesson");

  setHimachanLine(`「${selected}」ではじまるにほんご～開始！`);

  $("word-card").classList.add("hidden");

  updateCounter();

  const actions = $("lesson-actions");

  actions.replaceChildren();

  // スタートボタン
  const start = document.createElement("button");

  start.type = "button";

  start.className = "primary";

  start.textContent = "スタート！開始！";

  start.addEventListener("click", () => {

    startTimer();

    nextWord();

  });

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

  stopTimer();

  // 再生中の音声を停止
  stopJapaneseSpeech();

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

    introducedWords = [];

    current = null;

    show("welcome");

  });

  actions.append(home);

}

// =====================================
// 学習した単語の一覧を作成
// =====================================

function createWordHistory() {

  const history = document.createElement("div");

  history.className = "word-history";

  history.style.margin = "20px 0";

  history.style.padding = "18px";

  history.style.background = "#fffdfb";

  history.style.border = "1px solid #eadfd4";

  history.style.borderRadius = "14px";

  history.style.textAlign = "left";

  const heading = document.createElement("h3");

  heading.textContent = "這次學到的單字";

  heading.style.marginTop = "0";

  heading.style.marginBottom = "8px";

  history.append(heading);

  const count = document.createElement("p");

  count.textContent =
    `這次學習了 ${introducedWords.length} 個單字。`;

  count.style.color = "#78685d";

  count.style.fontSize = "14px";

  history.append(count);

  const list = document.createElement("div");

  list.style.display = "grid";

  list.style.gap = "12px";

  introducedWords.forEach((word, index) => {

    const item = document.createElement("div");

    item.style.padding = "10px 0";

    item.style.borderTop = "1px solid #eadfd4";

    const number = document.createElement("span");

    number.textContent = `${index + 1}. `;

    number.style.color = "#bd7940";

    const written = document.createElement("strong");

    written.textContent = word.written;

    const reading = document.createElement("span");

    reading.textContent = `（${word.reading}）`;

    reading.style.marginLeft = "6px";

    // 単語ごとの音声ボタン
    const audio = document.createElement("button");

    audio.type = "button";

    audio.className = "audio-button audio-button-small";

    audio.textContent = "🔊";

    audio.setAttribute(
      "aria-label",
      `${word.reading} の発音を聞く`
    );

    audio.addEventListener("click", event => {

      event.preventDefault();

      speakJapanese(word.reading);

    });

    const meaning = document.createElement("p");

    meaning.textContent = word.meaning;

    meaning.style.margin = "5px 0 0 0";

    meaning.style.color = "#78685d";

    meaning.style.fontSize = "14px";

    item.append(
      number,
      written,
      reading,
      audio,
      meaning
    );

    list.append(item);

  });

  history.append(list);

  return history;

}

// =====================================
// 学習終了後の選択肢
// =====================================

function showCompletionChoices() {

  const actions = $("lesson-actions");

  actions.replaceChildren();

  // 学習した単語の一覧
  if (introducedWords.length > 0) {

    actions.append(createWordHistory());

  }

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

    stopTimer();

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

  stopTimer();

  // 再生中の音声を停止
  stopJapaneseSpeech();

  setHimachanLine(message);

  $("word-card").classList.add("hidden");

  $("counter").textContent = "";

  showCompletionChoices();

}

// =====================================
// 次の単語を表示
// =====================================

function nextWord() {

  // 前の単語の音声を停止
  stopJapaneseSpeech();

  // タイマーが終了していたら学習終了
  if (
    remainingSeconds <= 0 ||
    (timerEndAt !== null && Date.now() >= timerEndAt)
  ) {

    remainingSeconds = 0;

    stopTimer();

    finish("もう、おわり(結束)");

    return;

  }

  // 選択した頭文字の未表示単語を取得
  const candidates = words.filter(word =>

    word.initial === selected &&
    !introduced.includes(
      `${word.reading}|${word.written}`
    )

  );

  // 表示できる単語がなくなったら終了
  if (!candidates.length) {

    finish(

      introducedWords.length
        ? "這個假名的單字就到這裡囉！"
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

  // 学習した単語を記録
  introducedWords.push({

    reading: current.reading,

    written: current.written,

    meaning: current.meaning

  });

  // ひまちゃんのセリフ（ランダム3種類）
  const dialogues = [

    "うーん……",

    "えーと……",

    "あとは……"

  ];

  const randomDialogue =
    dialogues[Math.floor(Math.random() * dialogues.length)];

  setHimachanLine(randomDialogue);

  // 単語を表示
  $("reading").textContent = current.reading;

  $("written").textContent = current.written;

  $("meaning").textContent = current.meaning;

  $("word-card").classList.remove("hidden");

  updateCounter();

  const actions = $("lesson-actions");

  actions.replaceChildren();

  // 次の単語
  const more = document.createElement("button");

  more.type = "button";

  more.className = "primary";

  more.textContent = "繼續(つづける)";

  more.addEventListener("click", nextWord);

  // 学習終了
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
