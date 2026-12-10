"use strict";
/* ===== 학습 기능: 시간 고르기 · 이어하기 · 로드맵 · 레슨 플레이어 ===== */
(function(){
var h=W.h,store=W.store;

function prog(){var p=store.mem.progress;if(!p.lessons)p.lessons={};return p}
function lp(id){var p=prog();if(!p.lessons[id])p.lessons[id]={piece:0,done:[],completed:false};return p.lessons[id]}
function isDone(id){var l=prog().lessons&&prog().lessons[id];return !!(l&&l.completed)}
function built(id){return !!W.lessons[id]}
function nextLesson(){for(var i=0;i<W.PLAN.length;i++){var id=W.PLAN[i];if(!isDone(id)&&built(id))return id}return null}
function resumeId(){var last=prog().last;return (last&&built(last)&&!isDone(last))?last:nextLesson()}
function nextPlanned(){for(var i=0;i<W.PLAN.length;i++){var id=W.PLAN[i];if(!isDone(id))return id}return null}
function firstOpenPiece(id){var l=lp(id),d=l.done||[],n=W.lessons[id].pieces.length;for(var i=0;i<n;i++){if(!d[i])return i}return n-1}
function weekCount(){var ps=prog().lessons||{},n=0,lim=Date.now()-7*864e5;Object.keys(ps).forEach(function(k){if(ps[k].completed&&(ps[k].at||0)>lim)n++});return n}
function logEvt(o){o.t=Date.now();store.mem.log.push(o);if(store.mem.log.length>400)store.mem.log.splice(0,store.mem.log.length-400);store.saveMe("log")}
function lessonCtx(id){
  var a=store.mem.answers;if(!a[id])a[id]={};
  return {lesson:W.lessons[id],get:function(k){return a[id][k]},set:function(k,v){a[id][k]=v;store.saveMe("answers")}}}
function reviewLines(){var out=[];Object.keys(prog().lessons||{}).forEach(function(id){if(isDone(id)&&W.lessons[id]&&W.lessons[id].oneLine)out.push({id:id,t:W.lessons[id].title,line:W.lessons[id].oneLine})});return out}

/* ---------- 간격 복습 · 주간 학습일 ---------- */
var DAY=864e5,IV=[1,3,7,30],RV_N=3;
function dayN(t){var d=new Date(t==null?Date.now():t);return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/DAY)}
function strip(x){return String(x==null?"":x).replace(/<[^>]+>/g,"")}
function rv(){var p=prog();if(!p.rv)p.rv={};return p.rv}
function seedReviews(id){
  var l=W.lessons[id];if(!l)return;var r=rv(),due=dayN()+IV[0];
  function put(k){if(!r[k])r[k]={step:0,due:due}}
  if(l.oneLine)put(id+":line");
  l.pieces.forEach(function(p){p.blocks.forEach(function(b){if(b.t==="mcq"&&b.id)put(id+":"+b.id)})});
  (l.review||[]).forEach(function(x,i){put(id+":r"+i)});
  var a=store.mem.answers[id]||{};
  Object.keys(a).forEach(function(k){var v=a[k],g=v&&v.fb&&v.fb.gap;
    if(g&&!/모두 언급/.test(g)&&!r[id+":gap:"+k])r[id+":gap:"+k]={step:0,due:due,l:id,
      q:"지난번 「"+l.title+"」을 설명할 때 빠졌던 점을 채워서 다시 설명해 보세요.",a:"지난번 빠진 점: "+g+"\n핵심: "+strip(l.oneLine||l.core)}})}
function seedMissing(){var ps=prog().lessons||{},ch=false;Object.keys(ps).forEach(function(id){
  if(ps[id].completed&&W.lessons[id]&&!rv()[id+":line"]&&W.lessons[id].oneLine){seedReviews(id);rv()[id+":line"].due=dayN();ch=true}});
  if(ch)store.saveMe("progress")}
function rvItem(k){
  var r=rv()[k];if(!r)return null;
  if(r.q)return {q:r.q,a:r.a,id:r.l};
  var cut=k.lastIndexOf(":"),id=k.slice(0,cut),part=k.slice(cut+1),l=W.lessons[id],out=null;if(!l)return null;
  if(part==="line")return {id:id,q:"「"+l.title+"」의 핵심을 한 문장으로 써 보세요.",a:strip(l.oneLine)};
  if(/^r\d+$/.test(part)){var x=(l.review||[])[+part.slice(1)];return x?{id:id,q:x.q,a:x.a}:null}
  l.pieces.forEach(function(p){p.blocks.forEach(function(b){if(b.t==="mcq"&&b.id===part)out={id:id,q:strip(b.q),a:strip(b.opts[b.answer])+"\n"+strip(b.explain)}})});
  return out}
function dueList(){var r=rv(),t=dayN();return Object.keys(r).filter(function(k){return !r[k].done&&r[k].due<=t&&rvItem(k)}).sort(function(a,b){return r[a].due-r[b].due})}
function grade(k,ok){var r=rv()[k];if(!r)return;
  if(ok){r.step=(r.step||0)+1;if(r.step>=IV.length){r.done=true;r.due=null}else r.due=dayN()+IV[r.step]}
  else{r.step=0;r.due=dayN()+1}
  store.saveMe("progress")}
function weekDays(){var dow=(new Date().getDay()+6)%7,start=dayN()-dow,set={};
  (store.mem.log||[]).forEach(function(e){var d=dayN(e.t)-start;if(d>=0&&d<7)set[d]=1});
  return {set:set,dow:dow,n:Object.keys(set).length}}
function didToday(types){var t=dayN();return (store.mem.log||[]).some(function(e){return types.indexOf(e.type)>=0&&dayN(e.t)===t})}

/* ---------- 홈 ---------- */
function ring(pct,size,label){
  var r=(size-10)/2,c=2*Math.PI*r,off=c*(1-pct/100);
  return h("span",{class:"ring",style:"width:"+size+"px;height:"+size+"px",html:
    '<svg viewBox="0 0 '+size+' '+size+'" width="'+size+'" height="'+size+'" aria-hidden="true"><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="currentColor" stroke-opacity=".22" stroke-width="8"/><circle cx="'+size/2+'" cy="'+size/2+'" r="'+r+'" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+off.toFixed(1)+'" transform="rotate(-90 '+size/2+' '+size/2+')"/></svg><b>'+label+'</b>'})}
var HOUSE='<svg class="deco" viewBox="0 0 240 200" aria-hidden="true"><path d="M20 110 120 24l100 86" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 96v88h144V96" fill="none" stroke="currentColor" stroke-width="10" stroke-linejoin="round"/><rect x="100" y="126" width="40" height="58" rx="6" fill="currentColor"/></svg>';
function greet(){var hr=new Date().getHours();return hr<5?"늦은 시간이네요":hr<12?"좋은 아침이에요":hr<18?"안녕하세요":"오늘도 수고했어요"}
var WEEK_GOAL=4,WD=["월","화","수","목","금","토","일"];
var CHECK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function weekBox(wk){
  return h("div",{class:"week",role:"img","aria-label":"이번 주 "+wk.n+"일 학습, 목표 "+WEEK_GOAL+"일"},
    h("div",{class:"week-k"},h("b",{text:wk.n+" / "+WEEK_GOAL+"일"}),h("span",{text:wk.n>=WEEK_GOAL?"이번 주 목표 달성":"이번 주 목표"})),
    h("div",{class:"week-d"},WD.map(function(d,i){return h("span",{class:(wk.set[i]?"on ":"")+(i===wk.dow?"cur":"")},h("i",{html:wk.set[i]?CHECK:""}),h("small",{text:d}))})))}
function stepRow(n,title,sub,label,fn,done,primary){
  return h("li",{class:"tstep"+(done?" done":"")},
    h("span",{class:"tnum",html:done?CHECK:String(n)}),
    h("span",{class:"ttxt"},h("b",{text:title}),h("small",{text:sub})),
    label?h("button",{class:primary?"btn-hero":"btn-soft",onclick:fn},label):null)}
function home(root,ctx){
  seedMissing();
  var nid=nextLesson(),np=nextPlanned();
  var coreN=W.PLAN.length,doneN=W.PLAN.filter(isDone).length;
  var due=dueList(),wk=weekDays(),didRv=didToday(["review"]),didLs=didToday(["piece","lesson"]);
  var r=rv(),allK=Object.keys(r),learned=allK.filter(function(k){return r[k].done}).length,inRv=allK.length-learned;
  /* 오늘의 학습 */
  var today=h("section",{class:"hero today"},h("div",{class:"deco-wrap",html:HOUSE}));
  today.append(h("div",{class:"today-head"},
    h("div",null,h("div",{class:"eyebrow",text:greet()+", "+store.me+" 님"}),h("h1",{text:"오늘의 학습"})),weekBox(wk)));
  var steps=h("ol",{class:"tsteps"});
  var rvFirst=due.length>0;
  steps.append(stepRow(1,"복습 퀴즈",due.length?"전에 배운 내용에서 질문 "+Math.min(due.length,RV_N)+"개가 나와요 · 약 2분":
      (didRv?"오늘 퀴즈를 다 풀었어요":"아직 낼 문제가 없어요 · 레슨을 하나 끝내면 다음 날부터 퀴즈가 나와요"),
    due.length?"퀴즈 풀기":null,function(){ctx.go("learn/rv")},didRv&&!due.length,rvFirst));
  var rid=resumeId();
  if(rid){
    var l=W.lessons[rid],pi=firstOpenPiece(rid),started=(lp(rid).done||[]).some(Boolean);
    steps.append(stepRow(2,"새로 배우기",rid+" "+l.title+" · "+l.pieces.length+"단계 중 "+(pi+1)+"단계("+l.pieces[pi].title+") · 약 "+(l.pieces[pi].mins||8)+"분",
      started?"이어서 배우기":"배우러 가기",function(){ctx.go("learn/L/"+rid+"/"+pi)},false,!rvFirst))}
  else steps.append(stepRow(2,"새로 배우기",np?"다음 레슨 "+np+" "+(W.CURBY[np]||{}).title+" 은(는) 준비 중입니다":"모든 레슨을 마쳤습니다",null,null,false,false));
  today.append(steps);
  var side=h("div",{class:"hg-side"},monthCard());
  root.innerHTML="";root.append(h("div",{class:"home-grid"},h("div",{class:"hg-main"},today),side));
  /* 챕터 */
  root.append(h("div",{class:"sec-head"},h("h2",{text:"챕터"}),
    h("span",{class:"muted",text:"전체 "+coreN+"강 중 "+doneN+"강 완료"})));
  var cur=nid?W.CURBY[nid].mod:null,grid=h("div",{class:"chapters"});
  modList().forEach(function(m,i){
    var st=m.done===m.ids.length&&m.ids.length?"done":m.mod===cur?"now":m.built?"open":"soon";
    grid.append(h("button",{class:"chap c"+(i%4)+" "+st,onclick:function(){ctx.go("learn/M/"+m.mod)}},
      h("span",{class:"chap-top"},h("span",{class:"chap-n",text:"CHAPTER "+m.mod}),
        st==="now"?h("span",{class:"chap-badge",text:"학습 중"}):st==="done"?h("span",{class:"chap-badge",text:"완료"}):st==="soon"?h("span",{class:"chap-badge soon",text:"준비 중"}):null),
      h("b",{class:"chap-t",text:m.name}),
      h("span",{class:"chap-m",text:m.ids.length+"강 · 약 "+m.mins+"분"}),
      h("span",{class:"chap-bar"},h("i",{style:"width:"+(m.ids.length?Math.round(m.done/m.ids.length*100):0)+"%"})),
      h("span",{class:"chap-p",text:m.done+" / "+m.ids.length+" 완료"})))});
  root.append(grid)}
function modList(){
  return Object.keys(W.MODULES).map(function(k){
    var ids=W.CUR.filter(function(c){return String(c.mod)===k&&!c.e}).map(function(c){return c.id});
    return {mod:k,name:W.MODULES[k],ids:ids,done:ids.filter(isDone).length,built:ids.some(built),
      mins:ids.reduce(function(a,id){return a+(W.CURBY[id].mins||0)},0)}}).filter(function(m){return m.ids.length})}
function monthCard(){
  var now=new Date(),y=now.getFullYear(),mo=now.getMonth(),first=(new Date(y,mo,1).getDay()+6)%7,last=new Date(y,mo+1,0).getDate(),set={},n=0;
  (store.mem.log||[]).forEach(function(e){set[dayN(e.t)]=1});
  var cells=[];for(var i=0;i<first;i++)cells.push(h("span",{class:"mc e"}));
  for(var d=1;d<=last;d++){var k=dayN(new Date(y,mo,d,12).getTime()),on=!!set[k];if(on)n++;
    cells.push(h("span",{class:"mc"+(on?" on":"")+(d===now.getDate()?" cur":"")},on?h("i",{html:CHECK}):String(d)))}
  return h("section",{class:"card month","aria-label":(mo+1)+"월 출석 "+n+"일"},
    h("div",{class:"month-h"},h("h3",{text:(mo+1)+"월 출석"}),h("span",{class:"month-n"},h("b",{text:String(n)}),"일")),
    h("div",{class:"mgrid mhead"},WD.map(function(w){return h("span",{text:w})})),h("div",{class:"mgrid"},cells),
    h("p",{class:"muted",style:"margin:12px 0 0",text:"복습만 한 날도 출석으로 칩니다. 목표는 주 "+WEEK_GOAL+"일입니다."}))}
/* ---------- 챕터 화면: 강의 목록 ---------- */
function chapter(root,ctx,mod){
  var m=modList().filter(function(x){return x.mod===String(mod)})[0];if(!m){ctx.go("learn");return}
  var nid=nextLesson(),pct=Math.round(m.done/m.ids.length*100);
  var el=W.CUR.filter(function(c){return String(c.mod)===m.mod&&c.e}).map(function(c){return c.id});
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 홈으로"),
    h("section",{class:"chead"},h("div",{class:"chap-n",text:"CHAPTER "+m.mod}),h("h1",{text:m.name}),
      h("p",{class:"muted",text:m.ids.length+"강 · 약 "+m.mins+"분 · "+m.done+" / "+m.ids.length+" 완료"}),
      h("div",{class:"lprog"},h("i",{style:"width:"+pct+"%"}))));
  function list(ids,label){
    var ol=h("ol",{class:"clist"});
    ids.forEach(function(id,i){
      var c=W.CURBY[id],bt=built(id),dn=isDone(id),lpr=prog().lessons&&prog().lessons[id],partial=lpr&&(lpr.done||[]).some(Boolean)&&!dn;
      var st=dn?"완료":partial?"진행 중":bt?(id===nid?"다음":"열림"):"준비 중";
      ol.append(h("li",null,h("button",{class:"crow"+(dn?" done":"")+(id===nid?" next":"")+(bt?"":" soon"),onclick:function(){ctx.go(bt?"learn/L/"+id+"/"+(dn?0:firstOpenPiece(id)):"learn/preview/"+id)}},
        h("span",{class:"cnum",html:dn?CHECK:String(i+1)}),
        h("span",{class:"ctxt"},h("b",{text:c.title}),h("small",{text:c.q+"?"})),
        h("span",{class:"cmeta"},h("span",{class:"cst",text:st}),h("small",{text:c.mins+"분"})))))});
    root.append(h("div",{class:"card clcard"},label?h("div",{class:"cl-k",text:label}):null,ol))}
  list(m.ids);if(el.length)list(el,"심화 · 필요할 때 열기")}
/* ---------- 복습 진행 ---------- */
function reviewRun(root,ctx){
  ctx.immersive=true;
  var list=dueList().slice(0,RV_N),i=0,okN=0,box=h("div",{class:"rvwrap"});root.append(box);
  function finish(){
    box.innerHTML="";if(list.length)logEvt({type:"review",n:list.length});
    var more=dueList().length,nid=nextLesson();
    box.append(h("div",{class:"card rvdone"},h("div",{class:"rvbig",html:CHECK}),
      h("h2",{text:list.length?"퀴즈 "+list.length+"개를 풀었어요":"지금은 낼 문제가 없어요"}),
      list.length?h("p",{class:"muted",text:"알았다 "+okN+"개 · 몰랐다 "+(list.length-okN)+"개. 몰랐던 질문은 내일 다시 나옵니다."}):null,
      h("div",{class:"row",style:"justify-content:center;margin-top:14px"},
        nid?h("button",{class:"btn",onclick:function(){var r=resumeId();ctx.go("learn/L/"+r+"/"+firstOpenPiece(r))}},"새로 배우러 가기"):null,
        more?h("button",{class:"btn ghost",onclick:function(){ctx.go("learn/rv")}},"퀴즈 더 풀기 ("+more+"개)"):null,
        h("button",{class:"btn ghost",onclick:function(){ctx.go("learn")}},"홈으로"))))}
  function paint(){
    if(i>=list.length)return finish();
    var k=list[i],it=rvItem(k);box.innerHTML="";
    var ta=h("textarea",{class:"rvta","aria-label":"내 답",placeholder:"기억나는 대로 짧게 써 보세요. 단어 몇 개도 괜찮습니다."}),ans=h("div",{"aria-live":"polite"});
    var show=h("button",{class:"btn",onclick:function(){
      show.remove();ta.readOnly=true;
      ans.append(h("div",{class:"good rvans"},h("b",{text:"정답"}),h("p",{text:it.a})),
        h("p",{class:"muted",style:"margin:12px 0 8px",text:"내 답과 비교해 보세요. 핵심이 들어 있었나요?"}),
        h("div",{class:"row"},
          h("button",{class:"btn",onclick:function(){grade(k,true);okN++;i++;paint()}},"알았다"),
          h("button",{class:"btn ghost",onclick:function(){grade(k,false);i++;paint()}},"몰랐다")))}},"정답 보기");
    box.append(h("div",{class:"row",style:"justify-content:space-between"},
        h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 그만하기"),h("span",{class:"muted",text:"복습 퀴즈 "+(i+1)+" / "+list.length})),
      h("div",{class:"lprog"},h("i",{style:"width:"+Math.round(i/list.length*100)+"%"})),
      h("div",{class:"card rvcard"},it.id&&W.CURBY[it.id]?h("span",{class:"qtag",text:"레슨 "+it.id+" · "+W.CURBY[it.id].title}):null,
        h("h2",{class:"rvq",text:it.q}),ta,h("div",{class:"row",style:"margin-top:12px"},show),ans));
    ta.focus()}
  paint()}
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
/* ---------- 미리보기(아직 제작 전) · 복습 · 용어 ---------- */
function preview(root,ctx,id){
  var c=W.CURBY[id];if(!c){ctx.go("learn");return}
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("learn/M/"+c.mod)}},"‹ 챕터로"),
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
  if(pi===0&&!doneN&&lc.get("pre")===undefined&&c.q){
    var pta=h("textarea",{class:"rvta",id:"preq","aria-label":"내 생각",placeholder:"틀려도 됩니다. 지금 생각을 한두 줄로 적어 보세요."});
    function begin(v){lc.set("pre",v);ctx.go("learn/L/"+id+"/0")}
    root.append(h("div",{class:"rvwrap"},
      h("div",{class:"row",style:"justify-content:space-between"},h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 홈으로"),
        h("span",{class:"muted",text:"레슨 "+id+" · 약 "+c.mins+"분"})),
      h("div",{class:"card rvcard",style:"margin-top:16px"},h("span",{class:"qtag",text:"배우기 전에 먼저"}),
        h("h2",{class:"rvq",text:c.q+"?"}),
        h("p",{class:"muted",style:"margin:0 0 10px",text:"설명을 보기 전에 내 생각을 먼저 적어 두면 더 오래 기억됩니다. 레슨이 끝나면 처음 생각과 나란히 보여 드립니다."}),
        pta,h("div",{class:"row",style:"margin-top:12px"},
          h("button",{class:"btn",onclick:function(){begin(pta.value.trim())}},"적고 시작하기"),
          h("button",{class:"btn ghost",onclick:function(){begin("")}},"잘 모르겠어요, 바로 시작")))));
    return}
  var mainc=h("div",{class:"lmain"}),side=h("aside",{class:"lside"}),wrap=h("div",{class:"lwrap"});
  mainc.append(h("div",{class:"row",style:"justify-content:space-between"},h("button",{class:"chip",onclick:function(){ctx.go("learn")}},"‹ 홈으로"),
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
    h("span",{class:"muted",text:(pi+1)+" / "+n+" 단계"}),
    h("button",{class:"btn",onclick:function(){
      pr.done=pr.done||[];pr.done[pi]=true;
      if(pi<n-1){pr.piece=pi+1;store.saveMe("progress");logEvt({type:"piece",id:id,p:pi});ctx.go("learn/L/"+id+"/"+(pi+1))}
      else{pr.completed=true;pr.at=Date.now();seedReviews(id);store.saveMe("progress");logEvt({type:"lesson",id:id});ctx.go("learn/done/"+id)}}},pi<n-1?"다음 단계":"레슨 끝내기"))))}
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
  var l=W.lessons[id],nid=nextLesson(),np=nextPlanned(),pre=(store.mem.answers[id]||{}).pre,c=W.CURBY[id]||{};
  var n=Object.keys(rv()).filter(function(k){return k.indexOf(id+":")===0}).length;
  root.append(h("div",{class:"rvwrap"},
    h("div",{class:"card rvdone"},h("div",{class:"rvbig",html:CHECK}),h("h2",{text:id+" "+l.title+" 완료"}),
      h("p",{class:"muted",text:"이 레슨에서 퀴즈 "+n+"개가 만들어졌어요. 내일, 3일 뒤, 7일 뒤, 30일 뒤에 홈의 복습 퀴즈로 나옵니다."})),
    h("div",{class:"card"},h("h3",{text:c.q?c.q+"?":"오늘의 한 줄"}),
      h("div",{class:"cmp"},
        h("div",null,h("div",{class:"cmp-k",text:"배우기 전 내 생각"}),h("p",{text:pre?pre:"(적지 않고 시작했어요)"})),
        h("div",{class:"now"},h("div",{class:"cmp-k",text:"오늘의 한 줄"}),h("p",{html:l.oneLine})))),
    h("div",{class:"card"},nid?h("div",null,h("div",{class:"muted",text:"다음 레슨"}),h("h3",{text:nid+" "+W.lessons[nid].title}),
        h("p",{class:"muted",style:"margin:0 0 12px",text:"시간이 되면 계속 이어서 배워도 됩니다."}),
        h("div",{class:"row"},h("button",{class:"btn",onclick:function(){ctx.go("learn/L/"+nid+"/0")}},"다음 레슨 이어서"),
          h("button",{class:"btn ghost",onclick:function(){ctx.go("learn")}},"오늘은 여기까지"))):
      h("div",null,h("p",{style:"margin:0 0 12px",text:np?"다음 순서 "+np+" "+(W.CURBY[np]||{}).title+" 은(는) 준비 중입니다.":"모두 마쳤습니다."}),
        h("button",{class:"btn",onclick:function(){ctx.go("learn")}},"홈으로")))))}

W.feature({id:"learn",label:"학습",icon:"📖",order:1,render:function(root,ctx){
  var r=ctx.route;
  if(r[1]==="L")return player(root,ctx,r[2],+r[3]||0);
  if(r[1]==="done")return done(root,ctx,r[2]);
  if(r[1]==="preview")return preview(root,ctx,r[2]);
  if(r[1]==="review")return review(root,ctx,r[2]);
  if(r[1]==="rv")return reviewRun(root,ctx);
  if(r[1]==="M")return chapter(root,ctx,r[2]);
  if(r[1]==="terms")return terms(root,ctx);
  W.autoRefresh=false;home(root,ctx)}});
})();
