

const LEVELS=[
 {name:"N5 前半",desc:"",key:"n5-first"},
 {name:"N5 後半",desc:"",key:"n5-second"},
 {name:"N4 前半",desc:"",key:"n4-first"},
 {name:"N4 後半",desc:"",key:"n4-second"}
];

const $=id=>document.getElementById(id);

let levelIndex=0,qs=[],n=0,chosen=[],locked=false,records=[],currentTitle="",currentLevelQuestions=[];
let setIndex={};
let setCache={};
let selectRequest=0;

const fileFor=(key,num)=>`questions/${key}-${String(num).padStart(2,"0")}.json`;

function shuffle(a){
 let b=[...a];
 for(let i=b.length-1;i>0;i--){
  let j=Math.floor(Math.random()*(i+1));
  [b[i],b[j]]=[b[j],b[i]];
 }
 return b;
}

function page(id){
 ["home","quiz","result"].forEach(x=>
  $(x).classList.toggle("hidden",x!==id)
 );
}

// 問題集一覧を読み込む
async function loadIndex(){
 const res=await fetch("questions/index.json");

 if(!res.ok){
  throw new Error("問題集一覧を読み込めません：questions/index.json");
 }

 const data=await res.json();

 if(!data||typeof data!=="object"||Array.isArray(data)){
  throw new Error("index.jsonの形式が正しくありません。");
 }

 LEVELS.forEach(lv=>{
  const nums=data[lv.key];

  setIndex[lv.key]=Array.isArray(nums)
   ? [...new Set(nums.filter(num=>Number.isInteger(num)&&num>0))].sort((a,b)=>a-b)
   : [];
 });
}

// 個別の問題集を読み込む
async function loadSet(level,num){
 const cacheKey=`${level.key}-${num}`;

 if(setCache[cacheKey]){
  return await setCache[cacheKey];
 }

 const promise=(async()=>{
  const res=await fetch(fileFor(level.key,num));

  if(!res.ok){
   throw new Error("問題ファイルを読み込めません："+fileFor(level.key,num));
  }

  const data=await res.json();

  if(!Array.isArray(data)){
   throw new Error("問題ファイルの形式が正しくありません："+fileFor(level.key,num));
  }

  return data;
 })();

 setCache[cacheKey]=promise;

 try{
  return await promise;
 }catch(e){
  delete setCache[cacheKey];
  throw e;
 }
}

// 登録されている全問題集を読み込む
async function loadAll(level){
 const numbers=setIndex[level.key]||[];

 const groups=await Promise.all(
  numbers.map(async num=>{
   try{
    return await loadSet(level,num);
   }catch(e){
    console.error(e);
    return [];
   }
  })
 );

 return groups.flat();
}

function renderLevels(){
 const box=$("levels");
 box.innerHTML="";

 LEVELS.forEach((lv,i)=>{
  const b=document.createElement("button");
  b.className="level-card"+(i===levelIndex?" active":"");
  b.type="button";

  const s=document.createElement("strong");
  s.textContent=lv.name;

  const small=document.createElement("small");
  small.textContent=lv.desc;

  b.append(s,small);
  b.setAttribute("aria-pressed",String(i===levelIndex));
  b.onclick=()=>selectLevel(i);

  box.append(b);
  });
}

async function selectLevel(i){
 levelIndex=i;
 renderLevels();

 const request=++selectRequest;
 const lv=LEVELS[i];

 $("setTitle").textContent=lv.name+"｜選擇問題集";
 $("sets").innerHTML="";
 $("availableCount").textContent="讀取中…";

 const numbers=setIndex[lv.key]||[];

 // 登録された問題集を読み込む
 const loaded=await Promise.all(
  numbers.map(async num=>{
   try{
    const data=await loadSet(lv,num);
    return {num,data};
   }catch(e){
    console.error(e);
    return {num,data:[]};
   }
  })
 );

 // 読み込み中に別のレベルへ移動した場合は表示を更新しない
 if(request!==selectRequest)return;

 const available=loaded.filter(item=>item.data.length>0);
 const total=available.reduce((sum,item)=>sum+item.data.length,0);

 $("availableCount").textContent=`目前 ${total} 題`;

 // 登録されていて、問題データがある問題集だけ表示
 available.forEach(item=>{
  const num=item.num;
  const count=item.data.length;

  const card=document.createElement("div");
  card.className="topic";

  const tag=document.createElement("span");
  tag.className="tag";
  tag.textContent=`${lv.name}・問題集`;

  const h=document.createElement("h3");
  h.textContent=`第${num}單元（${count}問）`;

  const btn=document.createElement("button");
  btn.type="button";
  btn.textContent="挑戰這個單元";
  btn.onclick=()=>launchSet(i,num);

  card.append(tag,h,btn);
  $("sets").append(card);
 });

 // ランダム挑戦
 const random=document.createElement("div");
 random.className="topic";

 const tag=document.createElement("span");
 tag.className="tag";
 tag.textContent="隨機挑戰";

 const h=document.createElement("h3");
 h.textContent="隨機10問";

 const p=document.createElement("p");
 p.textContent="從此級別已收錄的題目中不重複出題";

 const btn=document.createElement("button");
 btn.textContent="隨機挑戰";
 btn.type="button";
 btn.disabled=total===0;
 btn.onclick=()=>launchRandom(i);

 random.append(tag,h,p,btn);
 $("sets").append(random);
}

// 問題集に挑戦
async function launchSet(i,num){
 page("quiz");
 $("courseName").textContent="讀取題目中…";

 try{
  const data=await loadSet(LEVELS[i],num);

  if(!data.length){
   page("home");
   return;
  }

  currentTitle=`${LEVELS[i].name}・第${num}組`;
  start(i,data,currentTitle);

 }catch(e){
  console.error(e);
  page("home");
  alert("問題ファイルを読み込めませんでした。ファイル一式を同じフォルダ構成で配置してください。");
 }
}

// ランダム10問
async function launchRandom(i){
 const data=await loadAll(LEVELS[i]);

 if(!data.length){
  alert("此級別目前還沒有題目。");
  return;
 }

 currentTitle=`${LEVELS[i].name}・隨機10個題目`;
 start(i,shuffle(data).slice(0,10),currentTitle);
}

function start(i,source,title){
 levelIndex=i;
 currentTitle=title;
 currentLevelQuestions=source;

 qs=source.map(q=>({
  prompt:q[0],
  words:q[1],
  explain:q[2],
  translation:q[3],
  display:shuffle(q[1])
 }));

 n=0;
 records=[];

 $("courseName").textContent=title;
 page("quiz");
 render();
}

function render(){
 chosen=[];
 locked=false;

 const q=qs[n];

 $("progress").textContent=`第 ${n+1} 題 / ${qs.length} 題`;
 $("scoreNow").textContent=`目前答對 ${records.filter(r=>r.ok).length} 題`;
 $("bar").style.width=`${n/qs.length*100}%`;
 $("prompt").textContent=q.prompt;
 $("feedback").innerHTML="";

 draw();
}

function draw(){
 const q=qs[n];

 $("slots").innerHTML="";
 $("bank").innerHTML="";

 chosen.forEach((w,i)=>{
  const b=document.createElement("button");
  b.type="button";
  b.className="word selected";
  b.textContent=w;

  b.onclick=()=>{
   if(!locked){
    chosen.splice(i,1);
    draw();
   }
  };

  $("slots").append(b);
 });

 q.display.forEach(w=>{
  const b=document.createElement("button");
  b.type="button";
  b.className="word";
  b.textContent=w;
  b.disabled=chosen.includes(w)||locked;

  b.onclick=()=>{
   chosen.push(w);
   draw();
  };

  $("bank").append(b);
 });

 $("check").disabled=chosen.length!==q.words.length||locked;
 $("clear").disabled=!chosen.length||locked;
}

$("clear").onclick=()=>{
 chosen=[];
 draw();
};

$("check").onclick=()=>{
 const q=qs[n];
 const ok=chosen.length===q.words.length&&chosen.every((w,i)=>w===q.words[i]);

 locked=true;
 records.push({q,ok});

 const f=document.createElement("div");
 f.className=`feedback ${ok?"good":"bad"}`;

 const strong=document.createElement("strong");
 strong.textContent=ok?"✓ 答對了！":"再接再厲！這題不正確。";

 const answer=document.createElement("div");
 answer.className="answer";
 answer.textContent=q.words.join("");

 const trans=document.createElement("div");
 trans.textContent=q.translation;

 const explain=document.createElement("div");
 explain.style.marginTop="8px";

 const label=document.createElement("b");
 label.textContent="文法解說：";

 explain.append(label,document.createTextNode(q.explain));

 f.append(
  strong,
  document.createElement("br"),
  document.createTextNode("正確句子："),
  answer,
  trans,
  explain
 );

 $("feedback").innerHTML="";
 $("feedback").append(f);

 const actions=document.createElement("div");
 actions.className="actions";

 const next=document.createElement("button");
 next.className="primary";
 next.textContent=n===qs.length-1?"查看練習結果":"下一題";

 next.onclick=()=>{
  n++;
  n===qs.length?result():render();
 };

 actions.append(next);
 $("feedback").append(actions);

 draw();
};

function result(){
 page("result");

 const c=records.filter(r=>r.ok).length;
 const w=records.length-c;
 const m=records.filter(r=>!r.ok);

 $("finalScore").textContent=`${c} / ${records.length}`;
 $("finalText").textContent=`共 ${records.length} 題，答對 ${c} 題！`;
 $("correct").textContent=c;
 $("wrong").textContent=w;
 $("finalBar").style.width=`${c/records.length*100}%`;

 $("review").innerHTML="";

 if(m.length){
  const h=document.createElement("h3");
  h.textContent="錯題複習";
  $("review").append(h);

  m.forEach((r,i)=>{
   const d=document.createElement("div");
   d.className="review-item";

   const title=document.createElement("b");
   title.textContent=`錯題 ${i+1}`;

   const prompt=document.createElement("div");
   prompt.textContent=r.q.prompt;

   const ans=document.createElement("div");
   ans.style.color="var(--good)";
   ans.textContent="正確答案："+r.q.words.join(" ");

   const ex=document.createElement("div");
   ex.className="small";
   ex.textContent=r.q.explain;

   d.append(title,prompt,ans,ex);
   $("review").append(d);
  });

 }else{
  $("review").textContent="太棒了！全部答對！";
 }

 $("retry").disabled=!m.length;

 $("retry").onclick=()=>{
  start(
   levelIndex,
   m.map(r=>[
    r.q.prompt,
    r.q.words,
    r.q.explain,
    r.q.translation
   ]),
   currentTitle+"・錯題複習"
  );
 };
}

function home(){
 page("home");
 selectLevel(levelIndex);
}

$("home1").onclick=$("home2").onclick=home;

$("again").onclick=()=>{
 start(levelIndex,currentLevelQuestions,currentTitle);
};

// 初期設定
async function init(){
 renderLevels();

 try{
  await loadIndex();
  await selectLevel(0);
 }catch(e){
  console.error(e);
  $("availableCount").textContent="讀取失敗";
  alert("問題集一覧を読み込めませんでした。questions/index.jsonを確認してください。");
 }
}

init();
