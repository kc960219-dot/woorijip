"use strict";
/* ===== 레슨 블록과 위젯 모음 =====
   블록 시그니처: W.block(이름, function(b, ctx){ return DOM })
   ctx: {lesson, get(id), set(id,v), rerender()}  — 상태는 개인 답변 문서에 레슨별로 저장된다. */
(function(){
var h=W.h,esc=W.esc;

/* ----- 데이터 카드 표시 (시장 기능과 공유) ----- */
var STATUS={confirmed:["확인","ok"],estimate:["추정","u"],unverified:["미확인","u"]};
W.cardView=function(c){
  var st=STATUS[c.status]||STATUS.unverified;
  var old=c.asOf&&W.daysBetween?false:false;
  var age=c.asOf?Math.round((Date.now()-new Date(c.asOf).getTime())/864e5):null;
  return h("div",{class:"dcard"},
    h("div",null,h("b",{text:c.label||"(이름 없음)"})," ",h("span",{class:"badge "+st[1],text:st[0]}),
      age!=null&&age>45?h("span",{class:"badge old",text:" 기준일 "+age+"일 지남"}):null),
    h("dl",null,h("dt",{text:"값"}),h("dd",{text:(c.value!==""&&c.value!=null?c.value:"—")+(c.unit?" "+c.unit:"")}),
      h("dt",{text:"기준일"}),h("dd",{text:c.asOf||"—"}),
      h("dt",{text:"출처"}),h("dd",{text:c.source||"—"}),
      c.note?h("dt",{text:"메모"}):null,c.note?h("dd",{text:c.note}):null))};

/* ----- 블록 ----- */
W.block("coach",function(b){return h("div",{class:"card coach"},h("div",{class:"av",text:"코치"}),h("div",{class:"say",html:b.html}))});
W.block("card",function(b){return h("div",{class:"card"},b.title?h("h2",{text:b.title}):null,h("div",{html:b.html||""}))});
W.block("html",function(b){return h("div",{html:b.html})});
W.block("terms",function(b){
  return h("div",{class:"terms"},h("b",{text:"오늘 나오는 말"}),h("ul",{style:"margin:6px 0 0;padding-left:1.1em"},
    b.items.map(function(t){return h("li",null,h("b",{text:t[0]}),": ",t[1])})))});
W.block("widget",function(b,ctx){var fn=W.widgets[b.name];if(!fn)return h("div",{class:"note",text:"위젯을 찾을 수 없습니다: "+b.name});return fn(b,ctx)});
W.block("alt",function(b,ctx){
  var box=h("div"),on=!!ctx.get(b.id+":on");
  function paint(){box.innerHTML="";if(on)box.append(h("div",{class:"good",style:"margin-top:10px",html:b.html}))}
  var btn=h("button",{class:"btn ghost",onclick:function(){on=!on;ctx.set(b.id+":on",on);paint()}},b.label||"잘 모르겠어요. 다른 방식으로 설명해 주세요");
  paint();return h("div",{class:"card"},h("div",{class:"row"},btn),box)});
W.block("exceptions",function(b){
  return h("div",{class:"card"},h("h2",{text:b.title}),b.intro?h("p",{text:b.intro}):null,
    b.items.map(function(i){return h("details",null,h("summary",{text:i[0]}),h("p",{style:"margin:8px 0 4px",text:i[1]}),h("p",{class:"muted",style:"margin:0",text:i[2]}))}),
    b.foot?h("p",{class:"muted",text:b.foot}):null)});
W.block("mcq",function(b,ctx){
  var box=h("div",{class:"card"}),pick=ctx.get(b.id);
  function paint(){box.innerHTML="";box.append(h("h2",{text:b.title||"이해 점검"}),h("p",{html:b.q}));
    b.opts.forEach(function(o,i){var cl="opt";if(pick===i)cl+=(i===b.answer?" right":" wrong");
      box.append(h("button",{class:cl,onclick:function(){pick=i;ctx.set(b.id,i);paint()}},o))});
    if(pick!=null)box.append(pick===b.answer?h("div",{class:"good",html:"<b>맞습니다.</b> "+b.explain}):h("div",{class:"note",html:"<b>다시 생각해 보세요.</b> "+b.hint}))}
  paint();return box});
W.block("datacard",function(b){
  var c=W.store.mem.cards[b.cardId],box=h("div",{class:"card"});
  box.append(h("h2",{text:b.title||"실제 시장에서는 어떻게 보일까요"}),b.html?h("div",{html:b.html}):null);
  if(c)box.append(W.cardView(c));
  else box.append(h("div",{class:"dcard"},h("b",{text:b.label||"데이터 카드"})," ",h("span",{class:"badge u",text:"아직 값 없음"}),
    h("p",{class:"muted",style:"margin:6px 0 0",text:"월 1회 공식 자료로 값을 채웁니다. 시장 탭에서 직접 입력할 수도 있습니다. 값이 없으면 코치도 숫자를 말하지 않습니다."})));
  box.append(h("p",{class:"muted",style:"margin-bottom:0",text:"모든 숫자는 값·기준일·출처·상태가 붙은 카드로만 들어옵니다."}));
  return box});
W.block("recordcta",function(b){
  var rt=W.recordTypes[b.type];
  return h("div",{class:"card"},h("h2",{text:b.title||"이 레슨의 과제"}),h("p",{html:b.html||""}),
    h("button",{class:"btn",onclick:function(){W.go("records/new/"+b.type+(b.kind?"/"+b.kind:""))}},(rt?rt.label:"기록")+" 쓰러 가기"))});
W.block("wrap",function(b,ctx){
  return h("div",null,
    h("div",{class:"card coach"},h("div",{class:"av",text:"코치"}),h("div",{class:"say"},
      h("p",null,h("b",{text:"오늘의 핵심 원칙"})),h("ol",{style:"margin:0 0 .6em;padding-left:1.2em"},b.principles.map(function(p){return h("li",{html:p})})),
      h("p",{class:"muted",text:b.foot||"원칙은 정답이 아니라 판단의 출발점입니다."}))),
    h("div",{class:"card"},h("h3",{text:"오늘의 한 줄"}),h("p",{style:"margin:0",html:b.oneLine}),
      h("p",{class:"muted",style:"margin:10px 0 0",text:"복습: 다음 레슨 시작 때 2분 질문, 2주 뒤와 6주 뒤에 다른 사례로 다시 묻습니다."}),
      b.next?h("p",{class:"muted",style:"margin:6px 0 0",html:"<b>다음</b>: "+b.next}):null))});

/* ----- 내 말로 설명 (AI 피드백, 없으면 키워드 점검) ----- */
W.block("teachback",function(b,ctx){
  var box=h("div",{class:"card"}),saved=ctx.get(b.id)||{text:"",conf:60,fb:null};
  var ta=h("textarea",{"aria-label":"내 답변",placeholder:b.placeholder||"생각나는 대로 적어도 됩니다.",oninput:function(){saved.text=ta.value;ctx.set(b.id,saved)}});
  ta.value=saved.text||"";
  var confv=h("b",{text:saved.conf+"%"});
  var conf=h("input",{type:"range",min:0,max:100,step:10,value:saved.conf,oninput:function(){saved.conf=+conf.value;confv.textContent=saved.conf+"%";ctx.set(b.id,saved)}});
  var stat=h("span",{class:"muted"}),fbox=h("div");
  var btn=h("button",{class:"btn",onclick:send},"코치에게 보내기");
  function paintFb(){fbox.innerHTML="";var f=saved.fb;if(!f)return;
    if(f.offline)fbox.append(h("div",{class:"note"},h("b",{text:"AI 연결 없이 간이 점검한 결과입니다."}),h("br"),f.good,h("br"),f.gap));
    else{fbox.append(h("div",{class:"good"},h("b",{text:"잘한 점"}),h("br"),f.good),h("div",{class:"note"},h("b",{text:"빠진 점"}),h("br"),f.gap),
      h("div",{class:"card",style:"margin:10px 0 0"},h("b",{text:"다음 질문"}),h("br"),f.next));}
    if(f.offline)fbox.append(h("button",{class:"btn ghost",style:"margin-top:8px",onclick:function(){
      var pr="[역할] 부동산 입문 코치. 정답을 길게 알려주지 말고 잘한 점 1개, 빠진 개념 1개(힌트로), 다음 질문 1개만 주세요.\n[레슨 핵심] "+b.core+"\n[질문] "+b.prompt.replace(/<[^>]+>/g,"")+"\n[내 답변] "+(saved.text||"");
      var done=function(){W.toast("복사했습니다. Claude에 붙여넣어 보세요.")},fail=function(){W.toast("복사가 안 됩니다. 직접 적어 가세요.")};
      try{navigator.clipboard.writeText(pr).then(done,fail)}catch(e){fail()}}},"Claude에 물어볼 프롬프트 복사"));
    fbox.append(h("div",{class:"muted",style:"margin-top:6px",text:"이해 수준 "+(f.level!=null?f.level:"-")+" / 3 · 내 확신도 "+saved.conf+"%"}))}
  function offline(t){var hit=[],miss=[];(b.keys||[]).forEach(function(k){(new RegExp(k[0]).test(t)?hit:miss).push(k[1])});
    return {offline:true,good:hit.length?"언급한 개념: "+hit.join(", "):"아직 핵심 개념이 보이지 않습니다.",gap:miss.length?"빠진 개념: "+miss.join(", ")+". 이 중 하나를 앞의 그림과 연결해 보세요.":"핵심 개념을 모두 언급했습니다.",next:"",level:Math.min(3,hit.length)}}
  async function send(){
    var t=(ta.value||"").trim();if(t.length<10){stat.textContent="조금 더 적어 주세요.";return}
    btn.disabled=true;stat.textContent="코치가 읽는 중...";
    var r=await W.coach.ask("[레슨 핵심] "+b.core+"\n[질문] "+b.prompt+"\n[학습자 답변] "+t+"\n[할 일] 정답을 길게 알려주지 말고, 잘한 점 1개, 빠진 개념 1개(힌트 형태), 다음 질문 1개를 주세요. 이해수준은 0~3 정수. 아래 JSON만 출력하세요.\n{\"good\":\"\",\"gap\":\"\",\"next\":\"\",\"level\":0}");
    var j=r.ok?W.coach.json(r.text):null;
    saved.fb=(j&&j.good)?{good:String(j.good),gap:String(j.gap||""),next:String(j.next||""),level:typeof j.level==="number"?j.level:null}:offline(t);
    saved.text=t;ctx.set(b.id,saved);btn.disabled=false;
    stat.textContent=(j&&j.good)?"":(r.ok?"AI 응답을 읽지 못해 간이 점검으로 대체했습니다.":"AI 연결 없이 간이 점검만 했습니다.");paintFb()}
  box.append(h("h2",{text:b.title||"내 말로 설명해 보세요"}),h("p",{html:b.prompt}),ta,
    h("div",{class:"sl"},h("label",null,h("span",{text:"이 답에 얼마나 자신 있나요? (나중에 실제 이해와 비교합니다)"}),confv),conf),
    h("div",{class:"muted",text:"코치에게 보내는 내용: 이 질문과 위 답변, 레슨 핵심 요약. 재무 정보는 보내지 않습니다."}),
    h("div",{class:"row",style:"margin-top:10px"},btn,stat),fbox);
  paintFb();return box});

/* ----- 위젯: 가상 인구 시뮬레이션 (설명용, 실제 시장 아님) ----- */
(function(){
  function rng(seed){var s=seed;return function(){s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
  function norm(r){var u=0,v;while(!u)u=r();v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v)}
  var pop=(function(){var r=rng(7),a=[];for(var i=0;i<100;i++){var z1=norm(r),z2=norm(r);a.push({inc:Math.exp(Math.log(6500)+0.35*z1),eq:Math.exp(Math.log(2.6)+0.75*(0.5*z1+0.87*z2))})}return a})();
  W.ann=function(rate,years){var i=rate/100/12,n=(years||30)*12;return 12*i/(1-Math.pow(1+i,-n))};
  function count(P,ltv,dsr,rate){var n=0;for(var k=0;k<pop.length;k++){var p=pop[k],cap=dsr/100*p.inc/W.ann(rate)/1e4,loan=Math.min(P*ltv/100,cap);if(p.eq+loan>=P)n++}return n}
  function flags(P,ltv,dsr,rate){return pop.map(function(p){var cap=dsr/100*p.inc/W.ann(rate)/1e4,loan=Math.min(P*ltv/100,cap);return p.eq+loan>=P})}
  W.widget("dots",function(b,ctx){
    var st=ctx.get(b.id)||{ltv:20,dsr:30,pred:null};var box=h("div",{class:"card"});
    function paint(){
      var f=flags(10,st.ltv,st.dsr,4.5),c=f.filter(Boolean).length;
      var grid=h("div",{class:"grid","aria-hidden":"true"});f.forEach(function(on){grid.append(h("div",{class:"dot"+(on?" on":"")}))});
      var ltvv=h("b",{text:st.ltv+"%"}),dsrv=h("b",{text:st.dsr+"%"}),cnt=h("div",{class:"big",text:c+"명"});
      function setv(k,v){st[k]=v;ctx.set(b.id,st);paint()}
      box.innerHTML="";
      box.append(h("h2",{text:"10억 원짜리 아파트, 사고 싶은 사람 100명"}),
        h("p",{html:"아래 점 100개는 이 집을 <b>사고 싶어 하는</b> 사람 100명입니다. 색이 칠해진 사람은 실제로 <b>살 수 있는</b> 사람입니다."}),
        h("div",{class:"muted",text:"가상의 설명용 숫자입니다. 금리 4.5%, 30년 상환으로 계산했습니다."}),grid,
        h("div",{class:"row",style:"justify-content:center"},cnt,h("div",{class:"muted",text:"/ 100명이 살 수 있음"})),
        h("div",{class:"sl"},h("label",null,h("span",null,h("b",{text:"LTV"})," 집값의 몇 %까지 빌려주나"),ltvv),
          h("input",{type:"range",min:0,max:80,step:5,value:st.ltv,"aria-label":"LTV",oninput:function(e){st.ltv=+e.target.value;ctx.set(b.id,st);updateOnly()}})),
        h("div",{class:"sl"},h("label",null,h("span",null,h("b",{text:"DSR"})," 연소득 중 원리금으로 쓸 수 있는 상한"),dsrv),
          h("input",{type:"range",min:20,max:60,step:5,value:st.dsr,"aria-label":"DSR",oninput:function(e){st.dsr=+e.target.value;ctx.set(b.id,st);updateOnly()}})),
        predBox());
      function updateOnly(){var f2=flags(10,st.ltv,st.dsr,4.5);grid.innerHTML="";f2.forEach(function(on){grid.append(h("div",{class:"dot"+(on?" on":"")}))});
        cnt.textContent=f2.filter(Boolean).length+"명";ltvv.textContent=st.ltv+"%";dsrv.textContent=st.dsr+"%"}
    }
    function predBox(){
      if(!st.pred){return h("div",null,h("p",{style:"margin:12px 0 6px",html:"<b>찍어보기 (선택)</b>: LTV를 20%에서 60%로 올리고 DSR을 30%로 두면, 살 수 있는 사람은 지금의 몇 배가 될까요?"}),
        h("div",{class:"chiprow"},[["1","거의 같다"],["2","2배 안팎"],["3","4배 이상"]].map(function(o){return h("button",{class:"chip",onclick:function(){st.pred=o[0];ctx.set(b.id,st);paint()}},o[1])})))}
      var a=count(10,20,30,4.5),b2=count(10,60,30,4.5);
      return h("div",{class:"good",style:"margin-top:12px",html:"실제로 해 보면 LTV 60%, DSR 30%에서 <b>"+b2+"명</b>입니다(LTV 20%일 때 "+a+"명). 사고 싶은 사람은 100명 그대로인데 살 수 있는 사람이 크게 늘었습니다. 슬라이더를 직접 움직여 확인해 보세요."})}
    paint();return box});
})();

/* ----- 위젯: 대출 부담 계산기 (입력은 직접 수정, AI에 보내지 않음) ----- */
W.widget("loanCalc",function(b,ctx){
  var st=ctx.get(b.id)||{loan:2,rate:4.5};var s=W.store.mem.settings||{};var box=h("div",{class:"card"});
  var loanv=h("b"),ratev=h("b"),pay=h("div",{class:"v"}),share=h("div",{class:"v"}),delta=h("p",{style:"margin:10px 0 0"});
  function upd(){var loan=st.loan*1e8,p=loan*W.ann(st.rate)/12/1e4,p2=loan*W.ann(st.rate+1)/12/1e4,inc=+(W.store.mem.settings||{}).income||0;
    loanv.textContent=st.loan.toFixed(1)+"억";ratev.textContent=st.rate.toFixed(1)+"%";pay.textContent=W.fmt(p)+"만원";
    share.textContent=inc>0?(p/inc*100).toFixed(0)+"%":"소득을 입력하면 표시";
    delta.innerHTML="금리가 1%p 오르면 월 <b>"+W.fmt(p2-p)+"만원</b> 늘어납니다.";ctx.set(b.id,st)}
  var inc=h("input",{type:"number",min:0,step:10,placeholder:"비워 두어도 됩니다","aria-label":"월 실수령액",value:s.income||"",
    oninput:function(e){W.store.mem.settings.income=+e.target.value||0;W.store.saveShared("settings");upd()}});
  box.append(h("h2",{text:b.title||"내 상황에 대 보면"}),h("p",{text:b.intro||"빌리는 돈이 같아도 금리가 오르면 월 부담이 얼마나 달라지는지 직접 움직여 보세요."}),
    h("div",{class:"sl"},h("label",null,h("span",{text:"대출 금액"}),loanv),h("input",{type:"range",min:0.5,max:5,step:0.5,value:st.loan,"aria-label":"대출 금액",oninput:function(e){st.loan=+e.target.value;upd()}})),
    h("div",{class:"sl"},h("label",null,h("span",{text:"금리"}),ratev),h("input",{type:"range",min:2,max:8,step:0.5,value:st.rate,"aria-label":"금리",oninput:function(e){st.rate=+e.target.value;upd()}})),
    h("div",{class:"sl"},h("label",null,h("span",{text:"부부 월 실수령액 (만원, 선택 입력)"})),inc),
    h("div",{class:"two"},h("div",{class:"stat"},h("div",{class:"k",text:"월 상환액 (30년 원리금균등)"}),pay),h("div",{class:"stat"},h("div",{class:"k",text:"월 실수령액 대비"}),share)),
    delta,h("div",{class:"note",html:"예시 계산입니다. 「실수령액 대비 %」는 세전 연소득과 모든 대출 원리금을 쓰는 DSR과 다릅니다. 입력한 소득은 부부 공유 설정에 저장되며 AI 코치에는 보내지 않습니다. 실제 대출 한도와 정책 수치는 금융기관 확인이 필요하고 여기에 반영되지 않았습니다."}));
  upd();return box});

/* ----- 위젯: 순서 맞추기 (누르는 순서대로 번호가 붙음) ----- */
W.widget("order",function(b,ctx){
  var st=ctx.get(b.id)||{picks:[],solved:false};var box=h("div",{class:"card"});
  var idx=b.items.map(function(_,i){return i});var shuf=idx.slice();
  var seed=b.seed||5;for(var i=shuf.length-1;i>0;i--){seed=(seed*1103515245+12345)%2147483648;var j=seed%(i+1);var t=shuf[i];shuf[i]=shuf[j];shuf[j]=t}
  if(shuf.every(function(v,i){return v===i}))shuf.push(shuf.shift());
  function paint(){
    box.innerHTML="";box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}));
    var list=h("div",{class:"ord"});
    shuf.forEach(function(orig){var pos=st.picks.indexOf(orig);var wrong=st.checked&&pos>=0&&pos!==orig;
      list.append(h("button",{class:(pos>=0?"picked":"")+(wrong?" bad":""),disabled:st.solved,onclick:function(){
        if(st.picks.indexOf(orig)>=0)st.picks=st.picks.filter(function(x){return x!==orig});else st.picks.push(orig);
        st.checked=false;if(st.picks.length===b.items.length){st.checked=true;st.solved=st.picks.every(function(v,i){return v===i})}
        ctx.set(b.id,st);paint()}},h("span",{class:"no",text:pos>=0?String(pos+1):""}),b.items[orig]))});
    box.append(list);
    if(st.checked&&!st.solved)box.append(h("div",{class:"note",html:b.retry||"순서가 아직 맞지 않습니다. 빨갛게 표시된 칸을 눌러 취소하고 다시 골라 보세요."}));
    if(st.solved)box.append(h("div",{class:"good",html:b.done}));
    if(st.picks.length&&!st.solved)box.append(h("button",{class:"btn ghost",onclick:function(){st={picks:[],solved:false};ctx.set(b.id,st);paint()}},"처음부터 다시"))}
  paint();return box});
})();
