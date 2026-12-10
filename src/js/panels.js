"use strict";
/* ===== 시장(데이터 카드) · 판단(월간 리뷰) · 도구(재무·질문 보관함·설정) ===== */
(function(){
var h=W.h,store=W.store;
W.uid=function(p){return (p||"r")+Date.now().toString(36)+Math.random().toString(36).slice(2,6)};
var ST=[["confirmed","확인됨"],["estimate","추정"],["unverified","미확인"]];

/* ---------- 시장: 데이터 카드 ---------- */
/* 레슨이 요청하는 카드 자리: 레슨의 datacard 블록에서 자동 수집 */
function slots(){var o={};Object.keys(W.lessons).forEach(function(id){W.lessons[id].pieces.forEach(function(p){p.blocks.forEach(function(b){
  if(b.t==="datacard"&&b.cardId&&!o[b.cardId])o[b.cardId]={label:b.label||b.cardId,lesson:id}})})});return o}
function market(root,ctx){
  var r=ctx.route;
  if(r[1]==="new"){var sl=r[2]&&slots()[r[2]];
    if(sl&&store.mem.cards[r[2]])return cardForm(root,ctx,JSON.parse(JSON.stringify(store.mem.cards[r[2]])),false);
    return cardForm(root,ctx,{id:sl?r[2]:W.uid("c"),label:sl?sl.label:"",value:"",unit:"",asOf:W.today(),source:"",status:"unverified",note:""},true)}
  if(r[1]==="edit"){var c=store.mem.cards[r[2]];if(c)return cardForm(root,ctx,JSON.parse(JSON.stringify(c)),false)}
  W.autoRefresh=true;
  root.append(h("h2",{style:"font-size:1.35rem",text:"시장 · 데이터 카드"}),
    h("p",{class:"muted",text:"모든 숫자는 값·기준일·출처·상태가 붙은 카드로만 들어옵니다. 카드에 없는 숫자는 레슨과 코치도 사실처럼 말하지 않습니다."}));
  var all=store.list("cards"),stale=all.filter(function(c){return c.asOf&&Date.now()-new Date(c.asOf).getTime()>35*864e5});
  root.append(h("button",{class:"btn",onclick:function(){ctx.go("market/new")}},"+ 카드 추가"));
  if(stale.length)root.append(h("div",{class:"note",text:"갱신이 필요한 카드 "+stale.length+"개 (기준일이 35일을 넘음). 월 1회 공식 자료로 값을 고쳐 주세요."}));
  if(!all.length)root.append(h("div",{class:"empty",text:"아직 카드가 없습니다. 공식 통계에서 확인한 값을 직접 입력해 첫 카드를 만들어 보세요."}));
  var sl=slots(),open=Object.keys(sl).filter(function(k){return !store.mem.cards[k]});
  if(open.length){root.append(h("div",{class:"card"},h("h3",{text:"레슨이 기다리는 카드"}),h("p",{class:"muted",text:"아래 카드를 채우면 해당 레슨 화면에 값이 나타납니다."}),
    open.map(function(k){return h("div",{class:"row",style:"justify-content:space-between;margin:6px 0"},h("span",{text:sl[k].label+" (레슨 "+sl[k].lesson+")"}),h("button",{class:"chip",onclick:function(){ctx.go("market/new/"+k)}},"채우기"))})))}
  all.forEach(function(c){root.append(h("div",{style:"margin:10px 0"},W.cardView(c),h("button",{class:"chip",style:"margin-top:6px",onclick:function(){ctx.go("market/edit/"+c.id)}},"수정")))});
  root.append(h("div",{class:"note",text:"이 앱은 외부 사이트에서 값을 자동으로 가져오지 못합니다. 공식 자료에서 확인한 값을 입력하거나, Claude 대화에서 확인한 뒤 옮겨 적습니다. 상태는 직접 확인했으면 「확인됨」, 근거가 약하면 「추정」·「미확인」으로 둡니다."}))}
function cardForm(root,ctx,c,isNew){
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("market")}},"‹ 목록"),h("h2",{style:"margin-top:12px",text:isNew?"새 데이터 카드":"데이터 카드 수정"}));
  var f={};
  function fld(k,label,type,hint){var i=h("input",{type:type||"text",id:"c-"+k});i.value=c[k]==null?"":c[k];f[k]=i;root.append(h("div",{class:"fld"},h("label",{for:"c-"+k,text:label}),hint?h("p",{class:"hint",text:hint}):null,i))}
  fld("label","지표 이름 (예: 월간 아파트 거래량 · 서울)");fld("value","값");fld("unit","단위");fld("asOf","기준일","date","값이 가리키는 날짜입니다. 확인한 날이 아닙니다.");fld("source","출처","text","기관·페이지 이름을 적어 나중에 다시 확인할 수 있게 합니다.");
  var sel=h("select",{id:"c-status"},ST.map(function(s){return h("option",{value:s[0],selected:c.status===s[0]?true:null},s[1])}));
  root.append(h("div",{class:"fld"},h("label",{for:"c-status",text:"상태"}),sel),
    h("div",{class:"fld"},h("label",{for:"c-note",text:"메모 (해석 말고 사실만)"}),(function(){var t=h("textarea",{id:"c-note"});t.value=c.note||"";f.note=t;return t})()));
  root.append(h("div",{class:"row",style:"margin:14px 0"},
    h("button",{class:"btn",onclick:function(){c.label=f.label.value.trim();if(!c.label){W.toast("지표 이름을 적어 주세요.");return}
      c.value=f.value.value.trim();c.unit=f.unit.value.trim();c.asOf=f.asOf.value;c.source=f.source.value.trim();c.status=sel.value;c.note=f.note.value.trim();
      if(c.status==="confirmed"&&(!c.source||!c.asOf)){W.toast("확인됨으로 두려면 출처와 기준일이 필요합니다.");return}
      store.saveItem("cards",c);W.toast("저장했습니다.");ctx.go("market")}},"저장"),
    isNew?null:W.twoTap("삭제","한 번 더 누르면 삭제됩니다",function(){store.delItem("cards",c.id);ctx.go("market")})))}
W.feature({id:"market",label:"시장",icon:"📊",order:3,render:market});

/* ---------- 판단: 월간 리뷰 · 결정문 · 진단 ---------- */
function judge(root,ctx){
  W.autoRefresh=true;
  var preds=store.list("records","prediction"),due=preds.filter(function(p){return !p.data.res&&p.data.at&&p.data.at<=W.today()}),resd=preds.filter(function(p){return p.data.res});
  root.append(h("h2",{style:"font-size:1.35rem",text:"판단"}),h("p",{class:"muted",text:"배운 것을 쓰고, 내 판단이 맞았는지 확인하는 곳입니다."}));
  root.append(h("div",{class:"card"},h("h3",{text:"월간 리뷰와 예측 복기"}),
    h("p",{class:"muted",text:"한 달에 한 번 지표를 보고 예측을 남기고, 1·3개월 뒤에 맞춰 봅니다."}),
    due.length?h("div",{class:"note",text:"확인할 때가 된 예측 "+due.length+"개"}):h("p",{class:"muted",text:"지금 확인할 예측이 없습니다."}),
    due.map(function(p){return h("button",{class:"rec",onclick:function(){ctx.go("records/edit/"+p.id)}},h("div",{class:"tt",text:p.data.ind}),h("div",{class:"meta",text:"예측: "+p.data.dir+" · 확신 "+p.data.conf+"% · 확인일 "+p.data.at}))}),
    h("button",{class:"btn",onclick:function(){ctx.go("records/new/prediction")}},"+ 이번 달 예측 쓰기")));
  if(resd.length){var hit=resd.filter(function(p){return p.data.res==="맞음"}).length,part=resd.filter(function(p){return p.data.res==="부분적으로 맞음"}).length;
    var avg=Math.round(resd.reduce(function(a,p){return a+(+p.data.conf||0)},0)/resd.length);
    root.append(h("div",{class:"card"},h("h3",{text:"지금까지의 복기"}),
      h("div",{class:"two"},h("div",{class:"stat"},h("div",{class:"k",text:"확인한 예측"}),h("div",{class:"v",text:resd.length+"개"})),
        h("div",{class:"stat"},h("div",{class:"k",text:"맞음(부분 포함)"}),h("div",{class:"v",text:(hit+part)+"개"}))),
      h("p",{style:"margin:10px 0 0",text:"평균 확신도 "+avg+"% · 실제 적중 "+Math.round((hit+part*0.5)/resd.length*100)+"% (부분 맞음은 절반으로 계산)"}),
      resd.length<5?h("p",{class:"muted",text:"표본이 5개 미만이라 자신감과 적중의 차이를 판단하기엔 이릅니다."}):null))}
  root.append(h("div",{class:"card"},h("h3",{text:"결정문"}),h("p",{class:"muted",text:"선택·이유·가정·틀릴 조건·부부 의견을 한 장에 남깁니다."}),
    h("div",{class:"row"},h("button",{class:"btn ghost",onclick:function(){ctx.go("records/new/decision")}},"+ 결정문 쓰기"),
      h("span",{class:"muted",text:store.list("records","decision").length+"개 작성됨"}))));
  root.append(h("div",{class:"card"},h("h3",{text:"AI 없이 푸는 진단"}),h("div",{class:"dcard"},h("span",{class:"badge u",text:"준비 중"}),
    h("p",{style:"margin:6px 0 0",text:"처음(0-2)에 한 번, 이후 분기마다 같은 8과제를 AI 없이 풀어 성장을 확인합니다. 0-2 레슨과 함께 열립니다."}))))}
W.feature({id:"judge",label:"판단",icon:"⚖️",order:4,render:judge});

/* ---------- 도구: 재무 · 질문 보관함 · 설정 ---------- */
function tools(root,ctx){
  var r=ctx.route,sec=r[1]||"";
  root.append(h("h2",{style:"font-size:1.35rem",text:"도구"}));
  var sub=h("div",{class:"sub"});
  [["","재무"],["qbox","질문 보관함"],["settings","설정"]].forEach(function(o){sub.append(h("button",{class:"pill","aria-pressed":String(sec===o[0]),onclick:function(){ctx.go("tools"+(o[0]?"/"+o[0]:""))}},o[1]))});
  root.append(sub);
  if(sec==="qbox")return qbox(root);
  if(sec==="settings")return settings(root,ctx);
  var st={};root.append(h("p",{class:"muted",text:"재무는 학습 내용이 아니라 바뀌는 입력값입니다. 값은 언제든 고치고, 레슨 본문에는 들어가지 않습니다."}),
    W.widgets.loanCalc({id:"tools-loan",title:"월 상환 부담 계산"},{get:function(k){return st[k]},set:function(k,v){st[k]=v}}),
    h("div",{class:"dcard"},h("span",{class:"badge u",text:"준비 중"}),h("p",{style:"margin:6px 0 0",text:"월 현금흐름·스트레스 테스트·매수 시점 비교는 13장(M13) 레슨과 함께 이 자리에 붙습니다."})))}
function qbox(root){
  var q=store.mem.qbox.slice().reverse();
  if(!q.length)root.append(h("div",{class:"empty",text:"질문 보관함이 비어 있습니다. 레슨 중 궁금한 점을 적으면 여기에 쌓입니다."}));
  q.forEach(function(x){var lesson=W.lessons[x.lesson];
    root.append(h("div",{class:"card"},h("div",{class:"muted",text:(lesson?x.lesson+" "+lesson.title:x.lesson)+" · "+new Date(x.t).toLocaleDateString("ko-KR")}),
      h("p",{style:"margin:6px 0",text:x.q}),x.a?h("div",{class:"good",text:x.a}):h("div",{class:"muted",text:"아직 답이 없습니다."}),
      h("div",{class:"row",style:"margin-top:8px"},h("button",{class:"chip",onclick:function(){x.done=!x.done;store.saveMe("qbox");W.render()}},x.done?"해결됨 ✓ (되돌리기)":"해결됐어요"),
        h("button",{class:"chip",onclick:function(){var i=store.mem.qbox.indexOf(x);if(i>=0)store.mem.qbox.splice(i,1);store.saveMe("qbox");W.render()}},"삭제"))))});
  root.append(h("div",{class:"note",text:"여기에 쌓인 질문은 진도에 영향을 주지 않습니다. 월 1회 「우리 판단에 영향이 있나」로 골라 레슨에 넣을지 정합니다."}))}
function settings(root,ctx){
  var big=!!(store.mem.prefs&&store.mem.prefs.big);
  root.append(h("div",{class:"card"},h("h3",{text:"저장 방식"}),h("p",{style:"margin:0",text:store.mode==="db"?"부부 공유 저장소에 저장됩니다. 진도·답변·질문은 본인만, 기록·데이터 카드·재무 입력은 둘이 함께 봅니다.":"이 기기에만 저장됩니다(부부 공유 저장소에 연결되지 않은 상태)."}),
    h("p",{class:"muted",style:"margin:6px 0 0",text:"현재 사용자: "+store.me+(store.mode==="local"?"":" (계정으로 구분)")}),
    store.mode==="local"?h("div",{class:"row",style:"margin-top:8px"},["찬","인선"].map(function(n){return h("button",{class:"chip",onclick:function(){store.setWho(n);W.render()},"aria-pressed":String(store.me===n)},n)})):null));
  root.append(h("div",{class:"card"},h("h3",{text:"보기"}),h("button",{class:"chip","aria-pressed":String(big),onclick:function(){var b=!big;store.mem.prefs.big=b;store.saveMe("prefs");document.documentElement.style.setProperty("--fs",b?"20px":"17px");W.render()}},"글자 크게")));
  var ta=h("textarea",{readonly:true,style:"min-height:120px",value:""});
  root.append(h("div",{class:"card"},h("h3",{text:"내보내기"}),h("p",{class:"muted",text:"모든 기록과 진도를 텍스트로 꺼내 보관합니다. 저장소 문제에 대비해 가끔 복사해 두세요."}),
    h("button",{class:"btn ghost",onclick:function(){ta.value=store.exportAll();ta.focus();ta.select();
      var done=function(){W.toast("복사했습니다.")},fail=function(){W.toast("텍스트가 선택됐습니다. 길게 눌러 직접 복사해 주세요.")};
      try{navigator.clipboard.writeText(ta.value).then(done,fail)}catch(e){fail()}}},"내보내기"),h("div",{class:"sp"}),ta));
  if(store.mode==="local"){
    var file=h("input",{type:"file",accept:".json,application/json",style:"display:none",onchange:function(e){
      var f=e.target.files&&e.target.files[0];if(!f)return;
      var rd=new FileReader();rd.onload=function(){try{
        var d=JSON.parse(rd.result);if(!d||!d.mem||typeof d.mem!=="object")throw new Error("형식 오류");
        var n=0;Object.keys(d.mem).forEach(function(k){
          if(!(k in store.mem))return;
          store.mem[k]=d.mem[k];n++;
          var shared=(k==="settings"||k==="records"||k==="cards");
          store.lsSet(store.key(k,shared),d.mem[k])});
        W.toast("가져왔습니다 ("+n+"개 항목).");W.render()}catch(err){W.toast("이 파일은 가져올 수 없습니다.")}};
      rd.readAsText(f);e.target.value=""}});
    root.append(h("div",{class:"card"},h("h3",{text:"파일로 백업"}),
      h("p",{class:"muted",text:"기록과 진도를 파일로 저장해 두면 폰을 바꾸거나 브라우저 데이터를 지워도 되살릴 수 있습니다. 한 달에 한 번쯤 받아 두세요."}),
      h("div",{class:"row"},
        h("button",{class:"btn ghost",onclick:function(){try{
          var blob=new Blob([store.exportAll()],{type:"application/json"}),a=document.createElement("a");
          a.href=URL.createObjectURL(blob);a.download="woorijip-"+store.me+"-"+W.today()+".json";document.body.append(a);a.click();a.remove();
          W.toast("파일로 저장했습니다.")}catch(e){W.toast("이 환경에서는 파일 저장이 안 됩니다. 위 복사 기능을 쓰세요.")}}},"파일로 저장"),
        h("button",{class:"btn ghost",onclick:function(){file.click()}},"파일에서 가져오기")),file));}
  (function(){
    var inp=h("input",{type:"password",id:"gkey",autocomplete:"off",placeholder:"AIza로 시작하는 키를 붙여 넣으세요"}),stat=h("p",{class:"muted",style:"margin:8px 0 0","aria-live":"polite",text:W.coach.key()?"키가 저장돼 있습니다.":"아직 키가 없습니다. 키가 없어도 레슨과 복습은 됩니다."});
    root.append(h("div",{class:"card"},h("h3",{text:"AI 코치 연결"}),
      h("p",{class:"muted",text:"구글 Gemini 키를 넣으면 '내 말로 설명'과 질문하기에 AI 코치가 답합니다. 키는 이 브라우저에만 저장되고, 질문을 보낼 때 구글로만 전송됩니다. 기기마다 한 번씩 넣어야 합니다."}),
      h("div",{class:"fld"},h("label",{for:"gkey",text:"Gemini API 키"}),inp),
      h("div",{class:"row"},
        h("button",{class:"btn",onclick:async function(){var k=inp.value.trim();if(k)W.coach.setKey(k);if(!W.coach.key()){stat.textContent="키를 먼저 넣어 주세요.";return}
          inp.value="";stat.textContent="연결을 시험하는 중...";var r=await W.coach.gemini("한국어로 한 문장만 답하세요: 연결이 되었나요?");
          stat.textContent=r.ok?"연결됐습니다. 코치 답: "+r.text.trim().slice(0,80):"연결하지 못했습니다 ("+r.reason+"). 키를 다시 확인해 주세요."}},"저장하고 연결 시험"),
        W.twoTap("키 지우기","한 번 더 누르면 지웁니다",function(){W.coach.setKey("");stat.textContent="키를 지웠습니다."})),stat))})();
  root.append(h("div",{class:"card"},h("h3",{text:"앱 정보"}),h("p",{class:"muted",style:"margin:0",text:"레슨 "+Object.keys(W.lessons).length+"개 제작됨 / 계획 "+W.CUR.length+"개 · 기록 유형 "+Object.keys(W.recordTypes).length+"개 · 메뉴 "+W.features.length+"개"})))}
W.feature({id:"tools",label:"도구",icon:"🛠",order:5,render:tools});
})();
