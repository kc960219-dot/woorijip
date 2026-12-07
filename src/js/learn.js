"use strict";
/* ===== 학습 기능: 시간 고르기 · 이어하기 · 로드맵 · 레슨 플레이어 ===== */
(function(){
var h=W.h,store=W.store;

function prog(){var p=store.mem.progress;if(!p.lessons)p.lessons={};return p}
function lp(id){var p=prog();if(!p.lessons[id])p.lessons[id]={piece:0,done:[],completed:false};return p.lessons[id]}
function isDone(id){var l=prog().lessons&&prog().lessons[id];return !!(l&&l.completed)}
function built(id){return !!W.lessons[id]}
function nextLesson(){for(var i=0;i<W.PLAN.length;i++){var id=W.PLAN[i];if(!isDone(id)&&built(id))return id}return null}
function nextPlanned(){for(var i=0;i<W.PLAN.length;i++){var id=W.PLAN[i];if(!isDone(id))return id}return null}
function firstOpenPiece(id){var l=lp(id),d=l.done||[],n=W.lessons[id].pieces.length;for(var i=0;i<n;i++){if(!d[i])return i}return n-1}
function weekCount(){var ps=prog().lessons||{},n=0,lim=Date.now()-7*864e5;Object.keys(ps).forEach(function(k){if(ps[k].completed&&(ps[k].at||0)>lim)n++});return n}
function logEvt(o){o.t=Date.now();store.mem.log.push(o);if(store.mem.log.length>400)store.mem.log.splice(0,store.mem.log.length-400);store.saveMe("log")}
function lessonCtx(id){
  var a=store.mem.answers;if(!a[id])a[id]={};
  return {lesson:W.lessons[id],get:function(k){return a[id][k]},set:function(k,v){a[id][k]=v;store.saveMe("answers")}}}
function reviewLines(){var out=[];Object.keys(prog().lessons||{}).forEach(function(id){if(isDone(id)&&W.lessons[id]&&W.lessons[id].oneLine)out.push({id:id,t:W.lessons[id].title,line:W.lessons[id].oneLine})});return out}

/* ---------- 홈 ---------- */
function home(root,ctx){
  var nid=nextLesson(),np=nextPlanned(),box=h("div");
  root.append(h("h2",{style:"font-size:1.35rem",text:store.me+"님, 오늘도 한 조각만 해요"}),
    h("p",{class:"muted",text:"정해진 시간표는 없습니다. 시간이 날 때 열고, 있는 시간만큼 하면 됩니다."}));
  /* 이어하기 */
  if(nid){
    var l=W.lessons[nid],pi=firstOpenPiece(nid),started=(lp(nid).done||[]).some(Boolean);
    root.append(h("div",{class:"card"},h("div",{class:"muted",text:started?"이어서":"다음 레슨"}),
      h("h3",{style:"font-size:1.1rem;margin:2px 0",text:nid+" "+l.title}),
      h("p",{class:"muted",style:"margin:0 0 10px",text:"조각 "+(pi+1)+"/"+l.pieces.length+" · "+l.pieces[pi].title+" · 약 "+(l.pieces[pi].mins||8)+"분"}),
      h("button",{class:"btn",onclick:function(){ctx.go("learn/L/"+nid+"/"+pi)}},started?"이어하기":"시작하기")))}
  else root.append(h("div",{class:"card"},h("h3",{text:"지금 열려 있는 레슨이 없습니다"}),
    h("p",{style:"margin:0",text:np?"다음 순서는 "+np+" "+(W.CURBY[np]||{}).title+" 입니다. 아직 제작 전이라 곧 채워 넣습니다.":"모든 레슨을 마쳤습니다."})));
  /* 시간 고르기 */
  var sug=h("div");
  root.append(h("div",{class:"card"},h("h3",{text:"지금 시간이 얼마나 있어요?"}),
    h("div",{class:"timebtn"},[5,10,20].map(function(m){return h("button",{class:"pill",onclick:function(){suggest(m,sug,ctx)}},m===20?"20분 이상":m+"분")})),sug,
    h("p",{class:"muted",style:"margin:8px 0 0",text:"중간에 끊어도 그 자리가 저장됩니다."})));
  /* 이번 주 */
  var wc=weekCount();
  root.append(h("div",{class:"card"},h("div",{class:"row",style:"justify-content:space-between"},
    h("div",null,h("b",{text:"이번 주"})," ",h("span",{class:"muted",text:"권장 레슨 2개 · 한 것 "+wc+"개"})),
    h("span",{class:"muted",text:"못 채워도 괜찮습니다"}))));
  /* 로드맵 */
  root.append(h("h2",{style:"margin-top:18px",text:"전체 지도"}),
    h("p",{class:"muted",text:"레슨 "+W.CUR.length+"개 · 핵심 "+W.CUR.filter(function(c){return !c.e}).length+"개, 심화 "+W.ELECTIVES.length+"개. 순서는 권장이고 건너뛸 수 있습니다."}));
  W.PHASES.forEach(function(ph){
    var doneN=ph.ids.filter(isDone).length,open=ph.ids.indexOf(np)>=0||(!np&&ph.n===1);
    var d=h("details",{class:"phase card",open:open?true:null},
      h("summary",null,ph.name," ",h("span",{class:"muted",text:ph.weeks+" · "+doneN+"/"+ph.ids.length})),
      h("div",{class:"bar"},h("i",{style:"width:"+Math.round(doneN/ph.ids.length*100)+"%"})),
      h("p",{class:"muted",style:"margin:4px 0",text:ph.goal}));
    ph.ids.forEach(function(id){d.append(row(id,ctx,id===np))});
    root.append(d)});
  var el=h("details",{class:"phase card"},h("summary",null,"심화 ",h("span",{class:"muted",text:"필요할 때 열기 · "+W.ELECTIVES.filter(isDone).length+"/"+W.ELECTIVES.length})));
  W.ELECTIVES.forEach(function(id){el.append(row(id,ctx,false,true))});
  root.append(el)}
function row(id,ctx,isNext,el){
  var c=W.CURBY[id],bt=built(id),dn=isDone(id),lpr=prog().lessons&&prog().lessons[id],partial=lpr&&(lpr.done||[]).some(Boolean)&&!dn;
  var st=dn?["완료","done"]:partial?["진행 중","now"]:bt?["열기","ready"]:["준비 중",""];
  return h("button",{class:"lessonrow"+(c.e?" el":""),onclick:function(){ctx.go(bt?"learn/L/"+id+"/"+(dn?0:firstOpenPiece(id)):"learn/preview/"+id)}},
    h("span",{class:"id",text:id}),h("span",{class:"t",text:c.title+(isNext?"  ← 다음":"")}),h("span",{class:"st "+st[1],text:st[0]}))}
function suggest(m,box,ctx){
  box.innerHTML="";var nid=nextLesson(),opts=[],rv=reviewLines();
  if(nid){var l=W.lessons[nid],pi=firstOpenPiece(nid),pm=l.pieces[pi].mins||8;
    if(m>=20)opts.push({t:nid+" "+l.title+" 계속하기 ("+(l.pieces.length-pi)+"조각 남음)",go:"learn/L/"+nid+"/"+pi});
    else if(pm<=m+2)opts.push({t:"다음 조각: "+nid+" "+l.pieces[pi].title+" (약 "+pm+"분)",go:"learn/L/"+nid+"/"+pi});
    else opts.push({t:"다음 조각은 약 "+pm+"분이라 조금 깁니다. 그래도 시작하기",go:"learn/L/"+nid+"/"+pi})}
  if(rv.length){var r=rv[Math.floor(Math.random()*rv.length)];opts.push({t:"1분 복습: "+r.id+" "+r.t,go:"learn/review/"+r.id})}
  if(m<=10)opts.push({t:"용어 카드 보기",go:"learn/terms"});
  if(!opts.length)opts.push({t:"전체 지도 보기",go:"learn"});
  opts.forEach(function(o){box.append(h("button",{class:"btn ghost",style:"width:100%;margin:6px 0;text-align:left",onclick:function(){ctx.go(o.go)}},o.t))})}

/* ---------- 미리보기(아직 제작 전) · 복습 · 용어 ---------- */
function preview(root,ctx,id){
  var c=W.CURBY[id];if(!c){ctx.go("learn");return}
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 지도로"),
    h("div",{class:"card",style:"margin-top:12px"},h("div",{class:"crumb",text:"M"+c.mod+" "+W.MODULES[c.mod]+" · 레슨 "+id+" · 약 "+c.mins+"분"}),
      h("h2",{text:c.title}),h("p",{html:"<b>이 레슨이 답하는 질문</b><br>"+W.esc(c.q)}),
      h("div",{class:"note",text:"아직 제작 전입니다. 계획된 순서에 맞춰 채워집니다."}),
      c.e&&W.TRIGGERS[id]?h("p",{class:"muted",text:"열리는 조건: "+W.TRIGGERS[id]}):null))}
function review(root,ctx,id){
  var l=W.lessons[id];if(!l){ctx.go("learn");return}
  root.append(h("div",{class:"card"},h("div",{class:"muted",text:"1분 복습 · "+id+" "+l.title}),h("h2",{text:"오늘의 한 줄"}),h("p",{html:l.oneLine}),
    h("p",{class:"muted",text:"소리 내어 내 말로 한 번 바꿔 말해 보세요. 이것만 해도 진도로 인정됩니다."}),
    h("button",{class:"btn",onclick:function(){logEvt({type:"review",id:id});ctx.go("learn")}},"했어요")))}
function terms(root,ctx){
  var all=[];Object.keys(W.lessons).forEach(function(id){W.lessons[id].pieces.forEach(function(p){p.blocks.forEach(function(b){if(b.t==="terms")b.items.forEach(function(t){all.push({id:id,t:t[0],d:t[1]})})})})});
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 돌아가기"),h("h2",{style:"margin-top:12px",text:"용어 카드"}));
  if(!all.length)root.append(h("div",{class:"empty",text:"아직 모은 용어가 없습니다."}));
  all.forEach(function(x){root.append(h("div",{class:"card"},h("b",{text:x.t}),h("p",{style:"margin:4px 0 0",text:x.d}),h("div",{class:"muted",text:"레슨 "+x.id})))})}

/* ---------- 레슨 플레이어 ---------- */
function player(root,ctx,id,pi){
  var l=W.lessons[id];if(!l){ctx.go("learn/preview/"+id);return}
  ctx.immersive=true;var c=W.CURBY[id],n=l.pieces.length;pi=Math.max(0,Math.min(n-1,pi));
  var p=l.pieces[pi],pr=lp(id);pr.piece=pi;prog().last=id;store.saveMe("progress");
  var lc=lessonCtx(id);
  root.append(h("div",{class:"row",style:"justify-content:space-between"},h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 오늘은 여기까지"),
    h("span",{class:"muted",text:"자동 저장됨"})),
    h("div",{class:"crumb",style:"margin-top:8px",text:"M"+c.mod+" "+W.MODULES[c.mod]+" › 레슨 "+id+" · 약 "+c.mins+"분"}),
    h("h2",{style:"font-size:1.35rem",text:l.title}),
    h("div",{class:"pieces",role:"tablist"},l.pieces.map(function(q,i){return h("button",{class:(pr.done&&pr.done[i]?"done":""),"aria-current":i===pi?"step":null,onclick:function(){ctx.go("learn/L/"+id+"/"+i)}},(pr.done&&pr.done[i]?"✓ ":"")+q.title+" · "+(q.mins||8)+"분")})));
  p.blocks.forEach(function(b){var fn=W.blocks[b.t];if(!fn){root.append(h("div",{class:"note",text:"알 수 없는 블록: "+b.t}));return}
    try{root.append(fn(b,lc))}catch(e){console.error(e);root.append(h("div",{class:"note",text:"블록을 그리다 문제가 생겼습니다: "+b.t}))}});
  root.append(askBox(l,pi));
  var bar=ctx.bar;
  bar.append(h("div",{class:"nav"},h("div",{class:"in"},
    h("button",{class:"btn ghost",disabled:pi===0,onclick:function(){ctx.go("learn/L/"+id+"/"+(pi-1))}},"이전"),
    h("span",{class:"muted",text:"조각 "+(pi+1)+" / "+n}),
    h("button",{class:"btn",onclick:function(){
      pr.done=pr.done||[];pr.done[pi]=true;
      if(pi<n-1){pr.piece=pi+1;store.saveMe("progress");ctx.go("learn/L/"+id+"/"+(pi+1))}
      else{pr.completed=true;pr.at=Date.now();store.saveMe("progress");logEvt({type:"lesson",id:id});ctx.go("learn/done/"+id)}}},pi<n-1?"다음 조각":"레슨 끝내기"))))}
function askBox(l,pi){
  var q=h("textarea",{style:"min-height:70px","aria-label":"질문",placeholder:"궁금한 것을 적어 주세요"}),stat=h("span",{class:"muted"}),out=h("div");
  var btn=h("button",{class:"btn ghost",onclick:async function(){
    var t=q.value.trim();if(!t){stat.textContent="질문을 적어 주세요.";return}
    var rec={q:t,lesson:l.id,piece:pi,t:Date.now(),a:null};store.mem.qbox.push(rec);store.saveMe("qbox");
    stat.textContent="보관함에 저장했습니다. 코치가 답하는 중...";btn.disabled=true;
    var r=await W.coach.ask("지금 레슨은 「"+l.title+"」입니다. 핵심: "+(l.core||"")+"\n질문: "+t+"\n4문장 이내로, 마지막 문장은 \"이제 레슨으로 돌아가 볼까요?\" 로 끝내세요.");
    btn.disabled=false;
    if(r.ok&&r.text){rec.a=r.text;store.saveMe("qbox");out.innerHTML="";out.append(h("div",{class:"good",text:r.text}));stat.textContent="";q.value=""}
    else{out.innerHTML="";out.append(h("div",{class:"note",text:"AI 연결이 없거나 지금은 답을 못 가져왔습니다. 질문은 보관함에 남아 있습니다."}));stat.textContent=""}}},"질문 보내기");
  return h("div",{class:"card"},h("details",null,h("summary",{text:"질문하기 (레슨은 그 자리에 그대로 있습니다)"}),h("div",{style:"margin-top:10px"},q,
    h("div",{class:"row",style:"margin-top:8px"},btn,stat),out)))}
function done(root,ctx,id){
  var l=W.lessons[id],nid=nextLesson(),np=nextPlanned();
  root.append(h("div",{class:"card coach"},h("div",{class:"av",text:"코치"}),h("div",{class:"say"},h("p",null,h("b",{text:store.me+"님, "+id+" "+l.title+" 끝났어요."})),
    h("p",{html:"오늘의 한 줄: "+l.oneLine}),h("p",{class:"muted",text:"2일 뒤에 짧은 질문 1개, 2주 뒤와 6주 뒤에는 다른 사례로 다시 물어봅니다."}))),
    h("div",{class:"card"},nid?h("div",null,h("div",{class:"muted",text:"다음 레슨"}),h("h3",{text:nid+" "+W.lessons[nid].title}),h("button",{class:"btn",onclick:function(){ctx.go("learn/L/"+nid+"/0")}},"바로 이어서")):
      h("p",{style:"margin:0",text:np?"다음 순서 "+np+" "+(W.CURBY[np]||{}).title+" 은(는) 아직 제작 전입니다.":"모두 마쳤습니다."}),
      h("div",{class:"sp"}),h("button",{class:"btn ghost",onclick:function(){ctx.go("learn")}},"여기까지 할게요")))}

W.feature({id:"learn",label:"학습",icon:"📖",order:1,render:function(root,ctx){
  var r=ctx.route;
  if(r[1]==="L")return player(root,ctx,r[2],+r[3]||0);
  if(r[1]==="done")return done(root,ctx,r[2]);
  if(r[1]==="preview")return preview(root,ctx,r[2]);
  if(r[1]==="review")return review(root,ctx,r[2]);
  if(r[1]==="terms")return terms(root,ctx);
  W.autoRefresh=false;home(root,ctx)}});
})();
