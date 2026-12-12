
const $ = id => document.getElementById(id);

const groups = {
  "清音": [..."あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"],
  "濁音": [..."がぎぐげござじずぜぞだぢづでどばびぶべぼ"],
  "半濁音": [..."ぱぴぷぺぽ"],
  "拗音": ["きゃ","きゅ","きょ","しゃ","しゅ","しょ","ちゃ","ちゅ","ちょ","にゃ","にゅ","にょ","ひゃ","ひゅ","ひょ","みゃ","みゅ","みょ","りゃ","りゅ","りょ","ぎゃ","ぎゅ","ぎょ","じゃ","じゅ","じょ","びゃ","びゅ","びょ","ぴゃ","ぴゅ","ぴょ"]
};

let words = [], selected = "", introduced = [], current = null;

async function loadWords() {
  try {
    const response = await fetch("api/words");
    if (!response.ok) throw new Error("API unavailable");
    words = await response.json();
  } catch {
    const response = await fetch("assets/seed-words.json");
    words = await response.json();
  }
}

function show(section) {
  ["welcome","picker","lesson"].forEach(id => $(id).classList.toggle("hidden", id !== section));
}

function buildPicker() {
  const root = $("kana-groups");
  const confirm = $("confirm");
  root.replaceChildren();

  Object.entries(groups).forEach(([name, letters]) => {
    const section = document.createElement("div");
    section.className = "kana-group";

    const heading = document.createElement("h3");
    heading.textContent = name;

    const grid = document.createElement("div");
    grid.className = "kana-grid";

    letters.forEach(letter => {
      const button = document.createElement("button");
      button.className = "kana";
      button.type = "button";
      button.textContent = letter;
      button.addEventListener("click", () => choose(letter, section));
      grid.append(button);
    });

    section.append(heading, grid);
    root.append(section);
  });

  root.append(confirm);
}

function choose(letter, section) {
  selected = letter;

  $("chosen-text").textContent = `「${letter}」ではじまるにほんごだね？ 「${letter}」開頭的日文，對嗎？`;

  section.append($("confirm"));
  $("confirm").classList.remove("hidden");
}

$("hello").addEventListener("click", () => {
  buildPicker();
  show("picker");
});

$("yes").addEventListener("click", () => {
  introduced = [];
  $("confirm").classList.add("hidden");
  show("lesson");

  $("himachan-line").textContent = `「${selected}」スタート！（開始囉！）`;

  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const start = document.createElement("button");
  start.className = "primary";
  start.textContent = "スタート！（開始！）";
  start.addEventListener("click", nextWord);

  actions.append(start);
});

$("no").addEventListener("click", () => {
  $("confirm").classList.add("hidden");
});

function finish(message) {
  $("himachan-line").textContent = message;
  $("word-card").classList.add("hidden");
  $("counter").textContent = "";

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const end = document.createElement("button");
  end.className = "primary";
  end.textContent = "おわり（結束）";
  end.addEventListener("click", () => {
    $("himachan-line").textContent = "ありがとうございました！謝謝你！";
    window.setTimeout(() => show("welcome"), 700);
  });

  actions.append(end);
}

function nextWord() {
  if (introduced.length >= 10) {
    finish("おわりね？（結束嗎？）");
    return;
  }

  const candidates = words.filter(word =>
    word.initial === selected &&
    !introduced.includes(`${word.reading}|${word.written}`)
  );

  if (!candidates.length) {
    finish(
      introduced.length
        ? "おわりね？（結束嗎？）"
        : `目前還沒有「${selected}」開頭的單字喔！`
    );
    return;
  }

  current = candidates[Math.floor(Math.random() * candidates.length)];
  introduced.push(`${current.reading}|${current.written}`);

  $("himachan-line").textContent = "うーん……";

  $("reading").textContent = current.reading;
  $("written").textContent = current.written;
  $("meaning").textContent = current.meaning;
  $("explanation").textContent = current.explanation;

  $("word-card").classList.remove("hidden");
  $("counter").textContent = `${introduced.length} / 10`;

  const actions = $("lesson-actions");
  actions.replaceChildren();

  const more = document.createElement("button");
  more.className = "primary";
  more.textContent = "つづける（繼續）";
  more.addEventListener("click", nextWord);

  const end = document.createElement("button");
  end.className = "secondary";
  end.textContent = "おわり（結束）";
  end.addEventListener("click", () => finish("ありがとうございました！謝謝你！"));

  actions.append(more, end);
}

loadWords();

