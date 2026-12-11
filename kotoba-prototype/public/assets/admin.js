const $ = id => document.getElementById(id);
const fields = ["reading","written","meaning","explanation","level","group","initial"];
let words = [], preview = [];

async function api(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {"Content-Type":"application/json", ...(options.headers || {})}
  });
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try { message = (await response.json()).error || message; } catch {}
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}
function status(message) { $("admin-status").textContent = message; }
function formData() {
  return Object.fromEntries(fields.map(key => [key, $(`f-${key}`).value.trim()]));
}
function fillForm(word = {}) {
  $("word-id").value = word.id || "";
  fields.forEach(key => $(`f-${key}`).value = word[key] || "");
}
function clearForm() { $("word-form").reset(); $("word-id").value = ""; }
$("clear-form").addEventListener("click", clearForm);

$("load-admin").addEventListener("click", async () => {
  try {
    words = await api("/api/admin/words");
    $("admin-work").classList.remove("hidden");
    renderWords();
    status(`読み込みました：${words.length}語`);
  } catch (error) {
    status(`管理APIに接続できません。D1とAccessの設定を確認してください。${error.message}`);
  }
});
$("word-form").addEventListener("submit", async event => {
  event.preventDefault();
  const data = formData();
  try {
    const id = $("word-id").value;
    if (id) await api("/api/admin/words", {method:"PUT", body:JSON.stringify({...data,id:Number(id)})});
    else await api("/api/admin/words", {method:"POST", body:JSON.stringify(data)});
    words = await api("/api/admin/words");
    renderWords(); clearForm(); status("保存しました。");
  } catch (error) { status(`保存できませんでした：${error.message}`); }
});
function renderWords() {
  const query = $("search").value.trim().toLowerCase();
  const level = $("filter-level").value, group = $("filter-group").value;
  const body = $("word-rows"); body.replaceChildren();
  words.filter(w =>
    (!query || [w.reading,w.written,w.meaning].join(" ").toLowerCase().includes(query)) &&
    (!level || w.level === level) && (!group || w.group === group)
  ).forEach(word => {
    const tr = document.createElement("tr");
    [word.reading,word.written,word.meaning,word.level].forEach(value => {
      const td = document.createElement("td"); td.textContent = value; tr.append(td);
    });
    const actions = document.createElement("td");
    const edit = document.createElement("button"); edit.textContent = "編集";
    edit.addEventListener("click", () => fillForm(word));
    const remove = document.createElement("button"); remove.textContent = "削除";
    remove.addEventListener("click", async () => {
      if (!confirm(`${word.reading}（${word.written}）を削除しますか？`)) return;
      try {
        await api("/api/admin/words", {method:"DELETE",body:JSON.stringify({id:word.id})});
        words = await api("/api/admin/words"); renderWords(); status("削除しました。");
      } catch (error) { status(`削除できませんでした：${error.message}`); }
    });
    actions.append(edit,remove); tr.append(actions); body.append(tr);
  });
}
["search","filter-level","filter-group"].forEach(id => $(id).addEventListener("input", renderWords));

$("paste-toggle").addEventListener("click", () => {
  $("paste-area").classList.toggle("hidden");
  $("parse-paste").classList.toggle("hidden");
});
function parseTabular(text) {
  return text.trim().split(/\r?\n/).map(line => line.split(/\t/));
}
function normalizeRows(matrix) {
  if (matrix.length && String(matrix[0][0]).trim().toLowerCase() === "reading") matrix.shift();
  return matrix.map(row => Object.fromEntries(fields.map((key,index) => [key,String(row[index] ?? "").trim()])))
    .filter(row => row.reading || row.written);
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function showPreview(rows) {
  preview = rows;
  const target = $("import-preview"); target.replaceChildren();
  const summary = document.createElement("p");
  summary.textContent = `読み込み候補：${rows.length}行。内容と列の対応を確認してください。`;
  target.append(summary);
  const table = document.createElement("table");
  const thead = document.createElement("thead"), headRow = document.createElement("tr");
  fields.forEach(key => { const th=document.createElement("th"); th.textContent=key; headRow.append(th); });
  thead.append(headRow); table.append(thead);
  const tbody = document.createElement("tbody");
  rows.forEach(row => {
    const tr=document.createElement("tr");
    fields.forEach(key => { const td=document.createElement("td"); td.textContent=row[key]; tr.append(td); });
    tbody.append(tr);
  });
  table.append(tbody);
  const wrap=document.createElement("div"); wrap.className="table-wrap"; wrap.append(table); target.append(wrap);
  const button=document.createElement("button"); button.className="primary"; button.textContent="確認した内容を登録";
  button.addEventListener("click", commitImport); target.append(button);
}
$("parse-paste").addEventListener("click", () => showPreview(normalizeRows(parseTabular($("paste-area").value))));
$("file-input").addEventListener("change", async event => {
  const file = event.target.files[0]; if (!file) return;
  try {
    let matrix;
    if (/\.(csv|tsv)$/i.test(file.name)) matrix = parseTabular(await file.text());
    else {
      if (!window.XLSX) throw new Error("Excel読み込みライブラリを読み込めません。CSVまたは貼り付けをお試しください。");
      const workbook = XLSX.read(await file.arrayBuffer(), {type:"array"});
      matrix = XLSX.utils.sheet_to_json(workbook.Sheets[workbook.SheetNames[0]], {header:1,defval:""});
    }
    showPreview(normalizeRows(matrix));
  } catch (error) { status(`ファイルを読み込めません：${error.message}`); }
});
async function commitImport() {
  if (!preview.length) { status("登録する行がありません。"); return; }
  const invalidIndex = preview.findIndex(row => fields.some(key => !row[key]));
  if (invalidIndex >= 0) { status(`${invalidIndex+1}行目に空欄があります。修正してください。`); return; }
  try {
    const result = await api("/api/admin/words/import", {method:"POST",body:JSON.stringify({words:preview})});
    words = await api("/api/admin/words"); renderWords();
    $("import-preview").replaceChildren(); status(`${result.count}語を登録しました。`);
  } catch (error) { status(`一括登録できませんでした：${error.message}`); }
}
