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
function ring(pct,size,label){
  var r=(size-10)/2,c=2*Math.PI*r,off=c*(1-pct/100);
  return h("span",{class:"ring",style:"width:"+size+"px;height:"+size+"px",html:
    '<svg viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" aria-hidden="true"><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="8"/><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 '+size/2+' '+size/2+')"/></svg><b>'+label+'</b>'})}
var HOUSE='<svg class="deco" viewBox="0 0 240 200" aria-hidden="true"><path d="M20 110 120 24l100 86" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 96v88h144V96" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/><rect x="100" y="126" width="40" height="58" rx="6" fill="currentColor"/></svg>';
function greet(){var hr=new Date().getHours();return hr<5?"늦은 시간이네요":hr<12?"좋은 아침이에요":hr<18?"안녕하세요":"오늘도 수고했어요"}
function home(root,ctx){
  var nid=nextLesson(),np=nextPlanned();
  var coreN=W.PLAN.length,doneN=W.PLAN.filter(isDone).length,wc=weekCount();
  /* 히어로: 지금 이어서 */
  var hero=h("section",{class:"hero"},h("div",{class:"deco-wrap",html:HOUSE}));
  hero.append(h("div",{class:"eyebrow",text:greet()+", "+store.me+" 님"}));
  if(nid){
    var l=W.lessons[nid],pi=firstOpenPiece(nid),started=(lp(nid).done||[]).some(Boolean),dn=(lp(nid).done||[]).filter(Boolean).length;
    hero.append(h("div",{class:"hero-row"},
      h("div",{class:"hero-main"},h("div",{class:"hero-k",text:started?"이어서 하기":"다음 레슨"}),
        h("h1",{text:l.title}),
        h("p",{text:"M"+W.CURBY[nid].mod+" "+W.MODULES[W.CURBY[nid].mod]+" · 조각 "+(pi+1)+"/"+l.pieces.length+" "+l.pieces[pi].title+" · 약 "+(l.pieces[pi].mins||8)+"분"}),
        h("button",{class:"btn-hero",onclick:function(){ctx.go("learn/L/"+nid+"/"+pi)}},started?"이어하기 →":"시작하기 →")),
      ring(Math.round(dn/l.pieces.length*100),96,dn+"/"+l.pieces.length)))}
  else hero.append(h("div",{class:"hero-main"},h("h1",{text:"지금 열려 있는 레슨을 모두 마쳤어요"}),
    h("p",{text:np?"다음은 "+np+" "+(W.CURBY[np]||{}).title+" 입니다. 곧 채워집니다.":"모든 레슨을 마쳤습니다."})));
  /* 통계 */
  var stats=h("div",{class:"stats"},
    [[doneN,"/"+coreN,"완료한 핵심 레슨"],[wc,"개","이번 주 한 레슨"],[(store.mem.qbox||[]).length,"개","질문 보관함"]].map(function(x){
      return h("div",{class:"stat2"},h("div",{class:"n"},String(x[0]),h("small",{text:x[1]})),h("div",{class:"k",text:x[2]}))}));
  /* 시간 고르기 */
  var sug=h("div");
  var timeCard=h("section",{class:"card"},h("h3",{style:"margin:0 0 4px",text:"지금 시간이 얼마나 있어요?"}),
    h("p",{class:"muted",style:"margin:0 0 6px",text:"시간에 맞춰 할 것을 골라 드립니다. 중간에 끊어도 자리가 저장됩니다."}),
    h("div",{class:"timebtn"},[5,10,20].map(function(m){return h("button",{class:"pill",onclick:function(){suggest(m,sug,ctx)}},m===20?"20분 이상":m+"분")})),sug);
  root.append(h("div",{class:"home-grid"},h("div",{class:"hg-main"},hero,stats),h("div",{class:"hg-side"},timeCard)));
  /* 전체 지도 */
  root.append(h("div",{class:"sec-head"},h("h2",{text:"전체 지도"}),
    h("span",{class:"muted",text:"핵심 "+coreN+"개 · 심화 "+W.ELECTIVES.length+"개 · 순서는 권장이며 건너뛸 수 있어요"})));
  var jr=h("div",{class:"journey"});
  W.PHASES.forEach(function(ph){
    var dN=ph.ids.filter(isDone).length,pct=Math.round(dN/ph.ids.length*100),open=ph.ids.indexOf(np)>=0||(!np&&ph.n===1);
    var d=h("details",{class:"phase2",open:open?true:null},
      h("summary",null,h("span",{class:"pn",text:String(ph.n)}),
        h("span",{class:"pt"},h("b",{text:ph.name}),h("small",{text:ph.weeks+" · "+dN+"/"+ph.ids.length})),
        h("span",{class:"pbar"},h("i",{style:"width:"+pct+"%"}))),
      h("p",{class:"goal",text:ph.goal}));
    var grid=h("div",{class:"tiles"});ph.ids.forEach(function(id){grid.append(tile(id,ctx,id===np))});d.append(grid);jr.append(d)});
  var el=h("details",{class:"phase2 el"},h("summary",null,h("span",{class:"pn",text:"+"}),
      h("span",{class:"pt"},h("b",{text:"심화"}),h("small",{text:"필요할 때 열기 · "+W.ELECTIVES.filter(isDone).length+"/"+W.ELECTIVES.length}))));
  var eg=h("div",{class:"tiles"});W.ELECTIVES.forEach(function(id){eg.append(tile(id,ctx,false))});el.append(eg);jr.append(el);
  root.append(jr)}
function tile(id,ctx,isNext){
  var c=W.CURBY[id],bt=built(id),dn=isDone(id),lpr=prog().lessons&&prog().lessons[id],partial=lpr&&(lpr.done||[]).some(Boolean)&&!dn;
  var st=dn?["완료","done"]:partial?["진행 중","now"]:bt?["열기","ready"]:["준비 중","soon"];
  return h("button",{class:"tile "+st[1]+(isNext?" next":""),onclick:function(){ctx.go(bt?"learn/L/"+id+"/"+(dn?0:firstOpenPiece(id)):"learn/preview/"+id)}},
    h("span",{class:"tid",text:id}),h("span",{class:"tt",text:c.title}),h("span",{class:"ts",text:(isNext?"다음 · ":"")+st[0]+(c.mins?" · "+c.mins+"분":"")}))}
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
  var lc=lessonCtx(id),doneN=(pr.done||[]).filter(Boolean).length;
  var mainc=h("div",{class:"lmain"}),side=h("aside",{class:"lside"}),wrap=h("div",{class:"lwrap"});
  mainc.append(h("div",{class:"row",style:"justify-content:space-between"},h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 오늘은 여기까지"),
    h("span",{class:"muted",text:"자동 저장됨"})),
    h("div",{class:"lprog",role:"progressbar","aria-valuemin":0,"aria-valuemax":n,"aria-valuenow":doneN},h("i",{style:"width:"+Math.round((doneN+0.5)/n*100)+"%"})),
    h("div",{class:"crumb",text:"M"+c.mod+" "+W.MODULES[c.mod]+" › 레슨 "+id+" · 약 "+c.mins+"분"}),
    h("h1",{class:"ltitle",text:l.title}),
    h("div",{class:"pieces",role:"tablist"},l.pieces.map(function(q,i){return h("button",{class:(pr.done&&pr.done[i]?"done":""),"aria-current":i===pi?"step":null,onclick:function(){ctx.go("learn/L/"+id+"/"+i)}},(pr.done&&pr.done[i]?"✓ ":"")+q.title+" · "+(q.mins||8)+"분")})));
  p.blocks.forEach(function(b){var fn=W.blocks[b.t];if(!fn){mainc.append(h("div",{class:"note",text:"알 수 없는 블록: "+b.t}));return}
    try{var el=fn(b,lc);if(b.t==="terms"){var w=h("div",{class:"terms-inline"});w.append(el);el=w}mainc.append(el)}catch(e){console.error(e);mainc.append(h("div",{class:"note",text:"블록을 그리다 문제가 생겼습니다: "+b.t}))}});
  mainc.append(askBox(l,pi));
  /* 오른쪽 패널(넓은 화면): 단계 · 오늘 나오는 말 */
  var terms=[];l.pieces.forEach(function(q){q.blocks.forEach(function(b){if(b.t==="terms")(b.items||[]).forEach(function(t){terms.push(t)})})});
  side.append(h("div",{class:"sp-k",text:"이 레슨"}),
    h("ol",{class:"steps"},l.pieces.map(function(q,i){var dn=pr.done&&pr.done[i];
      return h("li",null,h("button",{class:(i===pi?"cur ":"")+(dn?"ok":""),onclick:function(){ctx.go("learn/L/"+id+"/"+i)}},
        h("span",{class:"num",text:dn?"✓":String(i+1)}),h("span",{class:"st2"},h("b",{text:q.title}),h("small",{text:"약 "+(q.mins||8)+"분"}))))})));
  if(terms.length)side.append(h("div",{class:"sp-k",style:"margin-top:20px",text:"오늘 나오는 말"}),
    h("dl",{class:"sterms"},terms.map(function(t){return h("div",null,h("dt",{text:t[0]}),h("dd",{text:t[1]}))})));
  wrap.append(mainc,side);root.append(wrap);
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
