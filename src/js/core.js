"use strict";
/* ===== 우리집 학습실 · 코어 =====
   확장 규칙: 새 메뉴는 W.feature(), 새 레슨은 W.lesson(), 새 기록 유형은 W.recordType(),
   새 블록은 W.block(), 새 위젯은 W.widget() 으로 등록한다. 코어는 수정하지 않는다. */
var W = window.W = {features:[],lessons:{},widgets:{},blocks:{},recordTypes:{},route:"learn",cleanups:[],ver:1};

/* ---------- 도우미 ---------- */
function h(tag,attrs){
  var e=document.createElement(tag);
  if(attrs)for(var k in attrs){var v=attrs[k];if(v==null||v===false)continue;
    if(k==="class")e.className=v;else if(k==="html")e.innerHTML=v;else if(k==="text")e.textContent=v;
    else if(k.slice(0,2)==="on"&&typeof v==="function")e.addEventListener(k.slice(2),v);
    else e.setAttribute(k,v===true?"":v)}
  for(var i=2;i<arguments.length;i++)add(e,arguments[i]);
  return e}
function add(e,c){if(c==null||c===false)return;if(Array.isArray(c)){c.forEach(function(x){add(e,x)});return}
  e.append(c.nodeType?c:document.createTextNode(String(c)))}
function esc(t){return String(t==null?"":t).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function clone(o){return o===undefined?undefined:JSON.parse(JSON.stringify(o))}
function uid(p){return (p||"r")+Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function fmt(n){return Math.round(n).toLocaleString("ko-KR")}
function today(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function daysBetween(a,b){return Math.round((new Date(b)-new Date(a))/864e5)}
function race(p,ms){return Promise.race([p,new Promise(function(r){setTimeout(function(){r(null)},ms)})])}
function toast(msg){var t=h("div",{class:"toast",role:"status",text:msg});document.body.append(t);setTimeout(function(){t.remove()},2600)}
W.h=h;W.esc=esc;W.fmt=fmt;W.toast=toast;W.today=today;W.clone=clone;

/* ---------- 저장소: DB(부부 공유) 우선, 없으면 이 기기 저장 ---------- */
var ME_DOCS=["progress","answers","log","qbox","prefs"];   // 개인 (본인만 읽음)
var SH_DOCS=["settings"];                                   // 부부 공유 단일 문서
var SH_COLS=["records","cards"];                            // 부부 공유 컬렉션(문서 1개 = 항목 1개)
var store=W.store={
  mode:"local",uid:null,me:"찬",db:null,ready:false,err:null,
  mem:{progress:{},answers:{},log:[],qbox:[],prefs:{},settings:{},records:{},cards:{}},
  subs:[],timers:{},chains:{},
  on:function(fn){store.subs.push(fn);return function(){store.subs=store.subs.filter(function(x){return x!==fn})}},
  emit:function(){store.subs.slice().forEach(function(f){try{f()}catch(e){console.error(e)}})},
  lsGet:function(k){try{var s=localStorage.getItem(k);return s?JSON.parse(s):null}catch(e){return null}},
  lsSet:function(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
  key:function(k,shared){return "woorijip1:"+(shared?"shared:":store.me+":")+k},
  async init(){
    var ok=false;
    try{ok=await store.initDb()}catch(e){console.warn("db 사용 불가",e);ok=false}
    if(!ok){store.mode="local";store.loadLocal()}
    store.ready=true;
  },
  loadLocal:function(){
    var meName=store.lsGet("woorijip1:who");if(meName==="찬"||meName==="인선")store.me=meName;
    ME_DOCS.forEach(function(k){var v=store.lsGet(store.key(k));if(v!=null)store.mem[k]=v});
    SH_DOCS.concat(SH_COLS).forEach(function(k){var v=store.lsGet(store.key(k,true));if(v!=null)store.mem[k]=v});
  },
  async initDb(){
    if(!(window.claude&&window.claude.use))return false;
    var pair=await Promise.all([race(window.claude.use("db"),6000),race(window.claude.use("user"),6000)]);
    var db=pair[0],user=pair[1];if(!db||!user)return false;
    var id=await race(user.id(),6000);if(!id)return false;
    store.db=db;store.uid=id;store.mode="db";
    var base="data/users/"+id;
    for(var i=0;i<ME_DOCS.length;i++){var k=ME_DOCS[i],s=await db.collection(base).doc(k).get();
      if(s.exists&&s.data()&&s.data().v!=null)store.mem[k]=clone(s.data().v)}
    var nm=store.mem.prefs&&store.mem.prefs.name;if(nm==="찬"||nm==="인선")store.me=nm;
    for(var j=0;j<SH_DOCS.length;j++){var sd=await db.doc("shared/"+SH_DOCS[j]).get();if(sd.exists&&sd.data())store.mem[SH_DOCS[j]]=clone(sd.data().v||{})}
    SH_COLS.forEach(function(col){
      db.collection(col).onSnapshot(function(snap){var o={};snap.docs.forEach(function(d){var v=d.data();if(v)o[d.id]=clone(v)});store.mem[col]=o;store.emit()},
        function(e){store.err=e;console.warn(col,e)})});
    return true},
  /* 개인 문서 저장 */
  saveMe:function(k){
    if(store.mode==="local"){store.lsSet(store.key(k),store.mem[k]);return}
    clearTimeout(store.timers[k]);
    store.timers[k]=setTimeout(function(){store.chain("me:"+k,function(){
      return store.db.collection("data/users/"+store.uid).doc(k).set({v:clone(store.mem[k]),t:Date.now()})})},700)},
  saveShared:function(k){
    if(store.mode==="local"){store.lsSet(store.key(k,true),store.mem[k]);return}
    store.chain("sh:"+k,function(){return store.db.doc("shared/"+k).set({v:clone(store.mem[k]),t:Date.now()})})},
  /* 기록(공유 컬렉션 항목) */
  saveItem:function(col,item){
    item.updated=Date.now();store.mem[col][item.id]=item;
    if(store.mode==="local")store.lsSet(store.key(col,true),store.mem[col]);
    else store.chain(col+":"+item.id,function(){return store.db.collection(col).doc(item.id).set(clone(item))});
    store.emit()},
  delItem:function(col,id){
    delete store.mem[col][id];
    if(store.mode==="local")store.lsSet(store.key(col,true),store.mem[col]);
    else store.chain(col+":"+id,function(){return store.db.collection(col).doc(id).delete()});
    store.emit()},
  chain:function(key,fn){
    var prev=store.chains[key]||Promise.resolve();
    store.chains[key]=prev.then(fn).catch(function(e){
      var c=e&&e.code;
      if(c==="quota_exceeded")toast("저장 공간이 가득 찼습니다. 오래된 기록을 정리해 주세요.");
      else if(c==="invalid_argument")toast("이 계정은 저장 권한이 없습니다. 공유 설정을 확인해 주세요.");
      else toast("저장을 못 했습니다. 잠시 후 다시 시도해 주세요.");
      console.warn("저장 실패",key,e)})},
  setWho:function(name){
    store.me=name;
    if(store.mode==="local"){store.lsSet("woorijip1:who",name);store.loadLocal()}
    else{store.mem.prefs.name=name;store.saveMe("prefs")}
    store.emit()},
  list:function(col,type){return Object.keys(store.mem[col]).map(function(k){return store.mem[col][k]})
      .filter(function(r){return !type||r.type===type}).sort(function(a,b){return (b.updated||0)-(a.updated||0)})},
  exportAll:function(){return JSON.stringify({ver:W.ver,exported:new Date().toISOString(),who:store.me,mem:store.mem},null,2)}
};
W.my=function(k){return store.mem[k]};

/* ---------- AI 코치 (Claude 호출 · 없으면 null) ---------- */
var coachSvc=W.coach={
  _p:null,
  sample:function(){if(!coachSvc._p){coachSvc._p=(window.claude&&window.claude.use?race(window.claude.use("sample"),6000):Promise.resolve(null)).catch(function(){return null})}return coachSvc._p},
  PERSONA:"당신은 부동산을 거의 모르는 부부를 가르치는 코치입니다. 존댓말과 쉬운 말을 쓰고, 최신 정책·시장 수치는 지어내지 않으며 모르면 모른다고 합니다. 개인 재무 숫자는 받지 않았으므로 추측하지 않습니다. 칭찬보다 정확한 점검을 우선합니다.",
  GM:"https://generativelanguage.googleapis.com/v1beta",
  key:function(){return store.lsGet("woorijip1:gemini")||""},
  setKey:function(k){store.lsSet("woorijip1:gemini",k||"");store.lsSet("woorijip1:gemini-model","")},
  model:async function(key){
    var m=store.lsGet("woorijip1:gemini-model");if(m)return m;
    var r=await fetch(coachSvc.GM+"/models?pageSize=200",{headers:{"x-goog-api-key":key}});if(!r.ok)throw {code:"key"+r.status};
    var ms=((await r.json()).models||[]).filter(function(x){return (x.supportedGenerationMethods||[]).indexOf("generateContent")>=0}).map(function(x){return x.name});
    var fl=ms.filter(function(n){return /flash/.test(n)&&!/lite|preview|exp|image|tts|audio|live|thinking/.test(n)}).sort().reverse();
    m=ms.indexOf("models/gemini-flash-latest")>=0?"models/gemini-flash-latest":(fl[0]||ms[0]);if(!m)throw {code:"nomodel"};
    store.lsSet("woorijip1:gemini-model",m);return m},
  gemini:async function(text){
    var key=coachSvc.key();if(!key)return {ok:false,reason:"nokey"};
    try{var m=await coachSvc.model(key);
      var r=await fetch(coachSvc.GM+"/"+m+":generateContent",{method:"POST",headers:{"x-goog-api-key":key,"Content-Type":"application/json"},body:JSON.stringify({contents:[{parts:[{text:text}]}]})});
      if(!r.ok){if(r.status===404)store.lsSet("woorijip1:gemini-model","");return {ok:false,reason:"http"+r.status}}
      var j=await r.json(),ps=(((j.candidates||[])[0]||{}).content||{}).parts||[];
      return {ok:true,text:ps.map(function(p){return p.text||""}).join("")}}
    catch(e){return {ok:false,reason:(e&&e.code)||"network"}}},
  ask:async function(prompt){
    var s=await coachSvc.sample();if(!s)return coachSvc.gemini(coachSvc.PERSONA+"\n"+prompt);
    try{var r=await s(coachSvc.PERSONA+"\n"+prompt,{modelTier:"quick",cache:false});return {ok:true,text:(r&&r.text)||""}}
    catch(e){return {ok:false,reason:(e&&e.code)||"error"}}},
  json:function(t){try{var m=String(t).match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):null}catch(e){return null}}
};

/* ---------- 아이콘 (선 아이콘, 글자색을 따름) ---------- */
(function(){function ic(d){return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'}
W.ICONS={home:ic('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>'),
  learn:ic('<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 006.5 23H20v-5"/>'),
  records:ic('<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>'),
  market:ic('<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M21 20H3"/>'),
  judge:ic('<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-3 7a3.5 3.5 0 006 0z"/><path d="M19 7l-3 7a3.5 3.5 0 006 0z"/><path d="M8 21h8"/>'),
  tools:ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/>')}})();

/* ---------- 등록 함수 ---------- */
W.feature=function(f){W.features.push(f);W.features.sort(function(a,b){return (a.order||9)-(b.order||9)})};
W.lesson=function(l){W.lessons[l.id]=l};
W.widget=function(name,fn){W.widgets[name]=fn};
W.block=function(name,fn){W.blocks[name]=fn};
W.recordType=function(t){W.recordTypes[t.id]=t};

/* ---------- 라우터 · 화면 ---------- */
W.go=function(route){
  W.route=route;W.render()};
/* 한 번 더 눌러야 실행되는 버튼(confirm 대화상자는 쓸 수 없음) */
W.twoTap=function(label,confirmLabel,fn,cls){
  var b=h("button",{class:cls||"btn ghost"},label),t=null;
  b.addEventListener("click",function(){
    if(t){clearTimeout(t);t=null;fn();return}
    b.textContent=confirmLabel;t=setTimeout(function(){t=null;b.textContent=label},3500)});
  return b};
W.mount=function(fn){W.cleanups.push(fn)};
W.render=function(){
  W.cleanups.splice(0).forEach(function(f){try{f()}catch(e){}});
  W.autoRefresh=false;
  var main=document.getElementById("main"),bar=document.getElementById("bar");
  main.innerHTML="";bar.innerHTML="";
  var parts=W.route.split("/"),fid=parts[0],f=W.features.filter(function(x){return x.id===fid})[0]||W.features[0];
  var immersive=false,ctx={route:parts,go:W.go,set immersive(v){immersive=v},get immersive(){return immersive},bar:bar};
  if(!store.ready){main.append(h("div",{class:"empty",text:"불러오는 중..."}));return}
  if(!store.me||(store.mode==="db"&&!(store.mem.prefs&&store.mem.prefs.name))){main.append(whoView());return}
  try{f.render(main,ctx)}catch(e){console.error(e);main.append(h("div",{class:"note",text:"화면을 그리다 문제가 생겼습니다: "+e.message}))}
  document.body.classList.toggle("immersive",!!ctx.immersive);
  if(!ctx.immersive){
    var in_=h("div",{class:"in"},h("div",{class:"sbrand"},h("span",{class:"logo","aria-hidden":"true",html:W.ICONS.home}),h("span",{text:"우리집 학습실"})),h("div",{class:"swho",text:store.me+" 님"}));
    W.features.forEach(function(x){in_.append(h("button",{class:"tb","aria-current":x.id===f.id?"page":null,onclick:function(){W.go(x.id)}},
      h("span",{class:"ic","aria-hidden":"true",html:W.ICONS[x.id]||esc(x.icon||"•")}),h("span",{text:x.label})))});
    bar.append(h("div",{class:"tabbar"},in_))}
  window.scrollTo(0,0)};
function whoView(){
  return h("div",{class:"card"},h("h2",{text:"누가 쓰나요?"}),
    h("p",{text:"진도와 답변은 사람마다 따로 저장됩니다. 한 번만 고르면 됩니다."}),
    h("div",{class:"row"},["찬","인선"].map(function(n){return h("button",{class:"btn",onclick:function(){store.setWho(n);W.render()}},n)})),
    store.mode==="local"?h("p",{class:"muted",text:"지금은 이 기기에만 저장되는 모드입니다."}):null)}

/* ---------- 부팅 ---------- */
W.boot=async function(){
  document.getElementById("main").append(h("div",{class:"empty",text:"불러오는 중..."}));
  await store.init();
  store.on(function(){if(W.autoRefresh)W.render()});
  W.render();
  var big=store.mem.prefs&&store.mem.prefs.big;if(big)document.documentElement.style.setProperty("--fs","20px")};
