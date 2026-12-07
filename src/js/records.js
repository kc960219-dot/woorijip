"use strict";
/* ===== 기록 기능: 스키마로 만든 목록·폼·AI 검토 (지역·단지·임장·결정문·예측 공통) ===== */
(function(){
var h=W.h,store=W.store;
var KIND_LABEL={study:"학습 사례",real:"실제 후보"};
function isEmpty(f,v){
  if(v==null)return true;
  if(f.t==="list")return !(v||[]).some(function(x){return String(x).trim()});
  if(f.t==="evidence")return !(v||[]).some(function(x){return String(x.text||"").trim()});
  if(f.t==="scale")return false;
  return String(v).trim()===""}
function missing(rt,rec){return rt.fields.filter(function(f){return f.req&&isEmpty(f,rec.data[f.k])})}
function titleOf(rt,rec){return (rec.data[rt.title]||"").trim()||"(제목 없음)"}
function dateStr(t){var d=new Date(t||Date.now());return (d.getMonth()+1)+"월 "+d.getDate()+"일"}

/* ---------- 목록 ---------- */
function list(root,ctx){
  W.autoRefresh=true;
  var types=Object.keys(W.recordTypes),f=W.recFilter||(W.recFilter={type:"",kind:""});
  root.append(h("h2",{style:"font-size:1.35rem",text:"기록"}),
    h("p",{class:"muted",text:"왜 이것을 골랐는지 남깁니다. 나중에 맞았는지 확인하는 기준이 됩니다."}));
  var sub=h("div",{class:"sub"});
  [["","전체"]].concat(types.map(function(t){return [t,W.recordTypes[t].label]})).forEach(function(o){
    sub.append(h("button",{class:"pill","aria-pressed":String(f.type===o[0]),onclick:function(){f.type=o[0];W.render()}},o[1]))});
  root.append(sub);
  var sub2=h("div",{class:"sub"});
  [["","모두"],["study","학습 사례"],["real","실제 후보"]].forEach(function(o){
    sub2.append(h("button",{class:"pill","aria-pressed":String(f.kind===o[0]),onclick:function(){f.kind=o[0];W.render()}},o[1]))});
  root.append(sub2);
  var newRow=h("div",{class:"row",style:"margin-bottom:8px"});
  (f.type?[f.type]:types).forEach(function(t){newRow.append(h("button",{class:"btn ghost",style:"min-height:40px;padding:8px 12px;font-size:.9rem",onclick:function(){ctx.go("records/new/"+t+(f.kind?"/"+f.kind:""))}},"+ "+W.recordTypes[t].label))});
  root.append(newRow);
  var items=store.list("records",f.type).filter(function(r){return !f.kind||r.kind===f.kind});
  if(!items.length)root.append(h("div",{class:"empty",text:"아직 기록이 없습니다. 위 버튼으로 첫 기록을 만들어 보세요."}));
  items.forEach(function(r){var rt=W.recordTypes[r.type];if(!rt)return;var miss=missing(rt,r).length;
    root.append(h("button",{class:"rec",onclick:function(){ctx.go("records/edit/"+r.id)}},
      h("div",{class:"tt",text:titleOf(rt,r)}),
      h("div",{class:"meta"},rt.label+" · ",r.kind?h("span",{class:"badge "+r.kind,text:KIND_LABEL[r.kind]}):null," ",
        h("span",{class:"badge "+(miss?"u":"ok"),text:miss?"초안 · 빈 항목 "+miss:"완성"})," · "+dateStr(r.updated)+" · "+(r.author||""))))});
  root.append(h("div",{class:"note",text:"학습 사례는 예산과 무관한 연습용이고, 실제 후보는 우리가 정말 검토 중인 곳입니다. 둘을 섞으면 연습 결과가 실제 판단을 흐리기 때문에 따로 표시합니다."}))}

/* ---------- 폼 ---------- */
function form(root,ctx,rec,isNew){
  var rt=W.recordTypes[rec.type];if(!rt){ctx.go("records");return}
  var inputs={};
  root.append(h("button",{class:"chip",onclick:function(){ctx.go("records")}},"‹ 목록"),
    h("h2",{style:"margin-top:12px",text:(isNew?"새 ":"")+rt.label}),h("p",{class:"muted",text:rt.intro||""}));
  var cards=store.list("cards");
  rt.fields.forEach(function(f){
    var wrap=h("div",{class:"fld"}),id="f-"+f.k;
    var lab=h("label",{for:id},f.label+(f.req?" *":""));
    wrap.append(lab);if(f.hint)wrap.append(h("p",{class:"hint",text:f.hint}));
    var v=f.t==="kind"?rec.kind:rec.data[f.k];
    if(f.t==="text"||f.t==="date"){var i=h("input",{type:f.t==="date"?"date":"text",id:id});i.value=v||"";inputs[f.k]=function(){return i.value};wrap.append(i)}
    else if(f.t==="area"){var a=h("textarea",{id:id});a.value=v||"";inputs[f.k]=function(){return a.value};wrap.append(a)}
    else if(f.t==="select"||f.t==="kind"){
      var opts=f.t==="kind"?[["study","학습 사례"],["real","실제 후보"]]:f.opts.map(function(o){return [o,o||"선택 안 함"]});
      var s=h("select",{id:id},opts.map(function(o){return h("option",{value:o[0],selected:(v||(f.t==="kind"?"study":""))===o[0]?true:null},o[1])}));
      if(f.t==="kind"){inputs.__kind=function(){return s.value}}else inputs[f.k]=function(){return s.value};wrap.append(s)}
    else if(f.t==="scale"){var val=v==null?60:v,out=h("b",{text:val+"%"}),r=h("input",{type:"range",min:0,max:100,step:10,id:id,value:val,oninput:function(){out.textContent=r.value+"%"}});
      inputs[f.k]=function(){return +r.value};lab.append(" ",out);wrap.append(r)}
    else if(f.t==="list"){var rows=h("div"),vals=(v&&v.length?v.slice():[""]);
      function paintList(){rows.innerHTML="";vals.forEach(function(x,idx){var t=h("textarea",{style:"min-height:44px","aria-label":f.label+" "+(idx+1),oninput:function(){vals[idx]=t.value}});t.value=x;
        rows.append(h("div",{class:"li"},t,h("button",{class:"chip x","aria-label":"삭제",onclick:function(){vals.splice(idx,1);if(!vals.length)vals.push("");paintList()}},"✕")))})}
      paintList();wrap.append(rows,h("button",{class:"chip",onclick:function(){vals.push("");paintList()}},"+ 추가"));inputs[f.k]=function(){return vals.filter(function(x){return String(x).trim()})}}
    else if(f.t==="evidence"){var ev=h("div"),evs=(v&&v.length?clone2(v):[{text:"",cardId:""}]);
      function paintEv(){ev.innerHTML="";evs.forEach(function(x,idx){
        var t=h("textarea",{style:"min-height:44px","aria-label":"근거 "+(idx+1),oninput:function(){x.text=t.value}});t.value=x.text||"";
        var sel=h("select",{"aria-label":"연결할 데이터 카드",onchange:function(){x.cardId=sel.value;paintEv()}},
          h("option",{value:""},"(카드 연결 없음)"),cards.map(function(c){return h("option",{value:c.id,selected:x.cardId===c.id?true:null},(c.label||"카드")+" · "+(c.asOf||"기준일 없음"))}));
        var c=x.cardId&&store.mem.cards[x.cardId];
        ev.append(h("div",{class:"card",style:"margin:6px 0;padding:10px"},t,h("div",{class:"sp"}),sel,c?h("div",{style:"margin-top:8px"},W.cardView(c)):(x.text&&!x.cardId?h("p",{class:"muted",style:"margin:6px 0 0",text:"데이터 카드가 연결되지 않은 근거입니다. 숫자라면 시장 탭에서 카드를 만들어 연결하세요."}):null),
          h("button",{class:"chip",style:"margin-top:6px",onclick:function(){evs.splice(idx,1);if(!evs.length)evs.push({text:"",cardId:""});paintEv()}},"이 근거 삭제")))})}
      paintEv();wrap.append(ev,h("button",{class:"chip",onclick:function(){evs.push({text:"",cardId:""});paintEv()}},"+ 근거 추가"));inputs[f.k]=function(){return evs.filter(function(x){return String(x.text||"").trim()})}}
    else if(f.t==="link"){var pool=[];(f.types||[]).forEach(function(t){pool=pool.concat(store.list("records",t))});
      var ls=h("select",{id:id},h("option",{value:""},"(연결 없음)"),pool.map(function(r){return h("option",{value:r.id,selected:v===r.id?true:null},W.recordTypes[r.type].label+" · "+titleOf(W.recordTypes[r.type],r))}));
      inputs[f.k]=function(){return ls.value};wrap.append(ls)}
    root.append(wrap)});
  var stat=h("div"),critBox=h("div");
  function collect(){var d={};rt.fields.forEach(function(f){if(f.t==="kind")return;if(inputs[f.k])d[f.k]=inputs[f.k]()});
    rec.data=d;if(inputs.__kind)rec.kind=inputs.__kind();rec.author=rec.author||store.me;return rec}
  function save(quiet){collect();store.saveItem("records",rec);if(!quiet)W.toast("저장했습니다.");return rec}
  root.append(h("div",{class:"row",style:"margin:16px 0"},
    h("button",{class:"btn",onclick:function(){save();var m=missing(rt,rec);if(m.length)stat.replaceChildren(h("div",{class:"note",text:"초안으로 저장했습니다. 비어 있는 필수 항목: "+m.map(function(f){return f.label}).join(" / ")}));else stat.replaceChildren(h("div",{class:"good",text:"완성으로 저장했습니다."}));if(isNew){isNew=false}}},"저장"),
    h("button",{class:"btn ghost",onclick:function(){review(save(true),rt,critBox)}},"코치에게 검토받기"),
    isNew?null:W.twoTap("삭제","한 번 더 누르면 삭제됩니다",function(){store.delItem("records",rec.id);ctx.go("records")})),stat,critBox,
    h("div",{class:"muted",text:"코치에게 보내는 내용: 이 기록의 항목과 내용. 재무 숫자는 보내지 않으니 이 기록에 적지 마세요."}));
  if(rec.crit)showCrit(rec.crit,critBox)}
function clone2(o){return JSON.parse(JSON.stringify(o))}

/* ---------- 검토: 규칙 점검(항상) + 코치 의견(가능하면) ---------- */
function ruleCheck(rt,rec){
  var out=[],m=missing(rt,rec);
  m.forEach(function(f){out.push("비어 있음: "+f.label)});
  var ev=rt.fields.filter(function(f){return f.t==="evidence"})[0];
  if(ev&&!isEmpty(ev,rec.data[ev.k])){var ne=(rec.data[ev.k]||[]).filter(function(x){return !x.cardId}).length;
    if(ne)out.push("데이터 카드가 연결되지 않은 근거가 "+ne+"개 있습니다. 숫자라면 출처와 기준일을 확인할 수 있게 카드를 연결하세요.")}
  var cf=rt.fields.filter(function(f){return f.k==="conf"})[0];
  if(cf&&rec.data.conf>=80&&(isEmpty({t:"area"},rec.data.counter)))out.push("확신은 높은데 반대 근거가 비어 있습니다. 반대 쪽 근거를 먼저 찾아 보세요.");
  return out}
function showCrit(c,box){
  box.innerHTML="";var card=h("div",{class:"card"},h("h3",{text:"점검 결과"}));
  if(c.rules&&c.rules.length)card.append(h("div",{class:"note"},h("b",{text:"기록 점검"}),h("ul",{style:"margin:6px 0 0;padding-left:1.1em"},c.rules.map(function(x){return h("li",{text:x})}))));
  else card.append(h("div",{class:"good",text:"필수 항목은 모두 채워졌습니다."}));
  if(c.ai){["assumptions","counter","data"].forEach(function(k){var t={assumptions:"검증되지 않은 가정",counter:"빠진 반대 근거·반증",data:"확인하면 판단이 바뀔 수 있는 데이터"}[k];
    if(c.ai[k]&&c.ai[k].length)card.append(h("div",{class:"card",style:"margin:8px 0 0"},h("b",{text:t}),h("ul",{style:"margin:6px 0 0;padding-left:1.1em"},c.ai[k].map(function(x){return h("li",{text:String(x)})}))))})}
  else if(c.aiNote)card.append(h("p",{class:"muted",text:c.aiNote}));
  box.append(card)}
async function review(rec,rt,box){
  var crit={rules:ruleCheck(rt,rec),ai:null,aiNote:""};showCrit(Object.assign({},crit,{aiNote:"코치가 읽는 중..."}),box);
  var body=rt.fields.filter(function(f){return f.t!=="kind"&&f.t!=="link"}).map(function(f){var v=rec.data[f.k];
    if(f.t==="list")v=(v||[]).join(" / ");if(f.t==="evidence")v=(v||[]).map(function(x){var c=x.cardId&&store.mem.cards[x.cardId];return x.text+(c?" [카드: "+c.label+" "+c.value+(c.unit||"")+", 기준일 "+(c.asOf||"없음")+", 상태 "+c.status+"]":" [카드 없음]")}).join(" / ");
    return "- "+f.label+": "+(v==null||v===""?"(비어 있음)":v)}).join("\n");
  var r=await W.coach.ask("[기록 유형] "+rt.label+" ("+(KIND_LABEL[rec.kind]||"해당 없음")+")\n"+body+"\n[할 일] 이 기록을 비판적으로 점검하세요. 칭찬은 쓰지 말고, 최신 시장 수치는 지어내지 마세요. 아래 JSON만 출력하세요.\n{\"assumptions\":[\"검증되지 않은 가정 최대 2개\"],\"counter\":[\"빠진 반대 근거나 반증 1~2개\"],\"data\":[\"확인하면 판단이 바뀔 수 있는 데이터 1~2개\"]}");
  var j=r.ok?W.coach.json(r.text):null;
  if(j&&(j.assumptions||j.counter||j.data))crit.ai={assumptions:j.assumptions||[],counter:j.counter||[],data:j.data||[]};
  else crit.aiNote=r.ok?"코치 응답을 읽지 못했습니다. 위 기록 점검만 표시합니다.":"AI 연결이 없어 기록 점검만 했습니다.";
  rec.crit=crit;store.saveItem("records",rec);showCrit(crit,box)}

W.feature({id:"records",label:"기록",icon:"🗂",order:2,render:function(root,ctx){
  var r=ctx.route;
  if(r[1]==="new"){var rt=W.recordTypes[r[2]];if(!rt)return list(root,ctx);
    return form(root,ctx,{id:W.uid?W.uid():"r"+Date.now().toString(36)+Math.random().toString(36).slice(2,6),type:r[2],kind:r[3]||(rt.fields[0].t==="kind"?"study":null),data:{},created:Date.now(),author:store.me},true)}
  if(r[1]==="edit"){var rec=store.mem.records[r[2]];if(!rec)return list(root,ctx);return form(root,ctx,JSON.parse(JSON.stringify(rec)),false)}
  list(root,ctx)}});
})();
