"use strict";
/* ===== 추가 위젯: 자기 점검 지도, 매매·전세·월세 비교 ===== */
(function(){
var h=W.h;

/* 자기 점검 지도: 항목마다 3단계로 스스로 표시. 점수 없음. 값은 답변 문서에 저장되어 나중에 같은 지도로 다시 비교한다. */
W.widget("selfmap",function(b,ctx){
  var st=ctx.get(b.id)||{v:{}};var box=h("div",{class:"card"});
  var L=["처음 들어봄","들어는 봤는데 설명은 못 함","남에게 설명할 수 있음"];
  function paint(){
    box.innerHTML="";box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}));
    b.items.forEach(function(it,i){
      var cur=st.v[i];
      box.append(h("div",{style:"margin:12px 0 4px"},h("b",{text:(i+1)+". "+it[0]})),
        h("div",{class:"muted",style:"margin:0 0 6px",text:it[1]}),
        h("div",{class:"timebtn"},L.map(function(t,k){return h("button",{class:"pill"+(cur===k?" on":""),"aria-pressed":cur===k?"true":"false",onclick:function(){st.v[i]=k;ctx.set(b.id,st);paint()}},t)})))});
    var n=Object.keys(st.v).length;
    if(n<b.items.length)box.append(h("p",{class:"muted",text:"표시한 항목 "+n+" / "+b.items.length}));
    else{
      var g=[[],[],[]];b.items.forEach(function(it,i){g[st.v[i]].push(it[0])});
      box.append(h("div",{class:"good",html:"<b>내 출발점 지도</b>"}),
        h("div",{class:"note"},h("b",{text:"처음 들어봄 · "+g[0].length+"개"}),h("br"),g[0].join(", ")||"없음"),
        h("div",{class:"note"},h("b",{text:"들어는 봤음 · "+g[1].length+"개"}),h("br"),g[1].join(", ")||"없음"),
        h("div",{class:"note"},h("b",{text:"설명 가능 · "+g[2].length+"개"}),h("br"),g[2].join(", ")||"없음"),
        h("p",{class:"muted",html:b.after||"점수가 아닙니다. \"처음 들어봄\"이 많은 것은 정상이고, 오히려 가장 빨리 늘어나는 구간입니다."}))}}
  paint();return box});

/* 매매·전세·월세: 같은 집을 세 방식으로 쓰면 목돈과 월 비용이 어떻게 다른가 (예시 계산) */
W.widget("threeWays",function(b,ctx){
  var st=ctx.get(b.id)||{price:6,ratio:70,dep:0.5,conv:5};var box=h("div",{class:"card"});
  var out=h("div");
  function eok(x){return (Math.round(x*100)/100).toString().replace(/\.0+$/,"")+"억"}
  function upd(){
    var jeonse=st.price*st.ratio/100;if(st.dep>jeonse)st.dep=Math.floor(jeonse*2)/2;
    var rent=(jeonse-st.dep)*1e4*(st.conv/100)/12;
    out.innerHTML="";
    out.append(
      h("div",{class:"dcard"},h("b",{text:"매매 · 내 집으로 산다"}),h("p",{style:"margin:6px 0 0",html:"필요한 돈 <b>"+eok(st.price)+"</b> (대출로 일부를 채울 수 있음)<br>다달이 나가는 돈: 대출 이자 등 (집주인이 되는 대가)<br>나중에: 집을 팔면 그때 가격을 받음"})),
      h("div",{class:"dcard"},h("b",{text:"전세 · 큰 보증금을 맡기고 산다"}),h("p",{style:"margin:6px 0 0",html:"맡기는 돈 <b>"+eok(jeonse)+"</b><br>다달이 나가는 돈: 월세 없음<br>나중에: 계약이 끝나면 보증금을 <b>그대로</b> 돌려받음 (집주인이 줄 수 있어야 함)"})),
      h("div",{class:"dcard"},h("b",{text:"월세 · 작은 보증금 + 다달이 낸다"}),h("p",{style:"margin:6px 0 0",html:"맡기는 돈 <b>"+eok(st.dep)+"</b><br>다달이 나가는 돈: 약 <b>"+W.fmt(rent)+"만원</b><br>나중에: 보증금만 돌려받고, 낸 월세는 돌아오지 않음"})),
      h("div",{class:"note",html:"<b>갭 = 집값 − 전세금 = "+eok(st.price-jeonse)+"</b><br>전세를 끼고 집을 사면 필요한 현금이 대략 이만큼입니다 (세금·비용 제외). 전세가율이 높을수록 갭이 작아지고, 집값이 조금만 흔들려도 전세금이 집값에 가까워집니다."}));
    ctx.set(b.id,st)}
  function sl(label,key,min,max,step,fmt){
    var v=h("b");function show(){v.textContent=fmt(st[key])}
    var inp=h("input",{type:"range",min:min,max:max,step:step,value:st[key],"aria-label":label,oninput:function(e){st[key]=+e.target.value;show();upd()}});show();
    return h("div",{class:"sl"},h("label",null,h("span",{text:label}),v),inp)}
  box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}),
    sl("집값","price",3,15,0.5,eok),
    sl("전세가율 (전세금 ÷ 집값)","ratio",40,90,5,function(v){return v+"%"}),
    sl("월세로 할 때 보증금","dep",0,10,0.5,eok),
    sl("전월세 전환율 (연)","conv",3,8,0.5,function(v){return v.toFixed(1)+"%"}),
    out,h("div",{class:"muted",style:"margin-top:8px",html:b.foot||"예시 계산입니다. 실제 전세가율과 전환율은 지역·시기마다 다르고, 전환율에는 법으로 정해진 상한이 있어 정책 카드에서 날짜와 함께 확인합니다."}));
  upd();return box});
})();
(function(){
var h=W.h;
/* ㎡ ↔ 평 환산 (1평 ≈ 3.3058㎡) */
W.widget("areaConv",function(b,ctx){
  var st=ctx.get(b.id)||{sqm:84};var box=h("div",{class:"card"});var out=h("div",{class:"stat"});
  var v=h("b");
  function upd(){v.textContent=st.sqm+"㎡";out.innerHTML="";out.append(h("div",{class:"k",text:"약 몇 평?"}),h("div",{class:"v",text:(st.sqm/3.3058).toFixed(1)+"평"}));ctx.set(b.id,st)}
  box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}),
    h("div",{class:"sl"},h("label",null,h("span",{text:"면적(㎡)"}),v),h("input",{type:"range",min:20,max:135,step:1,value:st.sqm,"aria-label":"면적",oninput:function(e){st.sqm=+e.target.value;upd()}})),out,
    h("div",{class:"note",html:"84㎡(전용)는 약 25.4평이지만, 보통 <b>34평형</b>이라 부릅니다. 부르는 평수는 공급면적 기준이기 때문입니다. 단지마다 다릅니다."}));
  upd();return box});

/* 상황 분류: 상황마다 선택지 중 하나를 고르는 위젯 */
W.widget("leverSort",function(b,ctx){
  var st=ctx.get(b.id)||{v:{}};var box=h("div",{class:"card"});
  function paint(){box.innerHTML="";box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}));
    b.cases.forEach(function(c,i){var cur=st.v[i];
      box.append(h("div",{style:"margin:10px 0 4px"},h("b",{text:(i+1)+". "+c[0]})),
        h("div",{class:"timebtn"},b.options.map(function(o){var on=cur===o;
          return h("button",{class:"pill"+(on?(o===c[1]?" ok":" bad"):""),"aria-pressed":on?"true":"false",onclick:function(){st.v[i]=o;ctx.set(b.id,st);paint()}},o)})))});
    var n=Object.keys(st.v).length;
    if(n===b.cases.length&&b.cases.every(function(c,i){return st.v[i]===c[1]}))box.append(h("div",{class:"good",html:b.done}));
    else if(n===b.cases.length)box.append(h("div",{class:"note",text:"빨간 표시를 다시 눌러 골라 보세요."}))}
  paint();return box});
/* 줄다리기: 사려는 힘과 팔려는 힘 */
W.widget("tug",function(b,ctx){
  var st=ctx.get(b.id)||{buy:5,sell:5},box=h("div",{class:"card"}),out=h("div",{"aria-live":"polite"}),bv=h("b"),sv=h("b");
  function upd(){bv.textContent=st.buy+"명";sv.textContent=st.sell+"채";var d=st.buy-st.sell,t,c;
    if(d>=3){t="<b>가격이 오르는 쪽으로 힘을 받습니다.</b> 집은 적고 사려는 사람이 많으니, 파는 사람은 값을 올려 부르고 급한 사람은 그 값을 받아들입니다.";c="good"}
    else if(d<=-3){t="<b>가격이 내리는 쪽으로 힘을 받습니다.</b> 나온 집은 많고 사려는 사람이 적으니, 빨리 팔아야 하는 사람부터 값을 낮춥니다.";c="note"}
    else{t="<b>힘이 비슷합니다.</b> 가격이 크게 움직일 이유가 적습니다. 거래는 각자의 사정에 따라 이뤄집니다.";c="card"}
    var pos=Math.max(4,Math.min(96,50+d*5));
    out.innerHTML="";out.append(h("div",{class:"tugbar","aria-hidden":"true"},h("span",{class:"tl",text:"내림"}),h("i",{style:"left:"+pos+"%"}),h("span",{class:"tr",text:"오름"})),h("div",{class:c,style:"margin:10px 0 0",html:t}));ctx.set(b.id,st)}
  box.append(h("h2",{text:b.title}),h("p",{html:b.prompt}),
    h("div",{class:"sl"},h("label",null,h("span",{text:"살 수 있고 사려는 사람"}),bv),h("input",{type:"range",min:1,max:10,step:1,value:st.buy,"aria-label":"사려는 사람 수",oninput:function(e){st.buy=+e.target.value;upd()}})),
    h("div",{class:"sl"},h("label",null,h("span",{text:"팔려고 나온 집"}),sv),h("input",{type:"range",min:1,max:10,step:1,value:st.sell,"aria-label":"팔려고 나온 집 수",oninput:function(e){st.sell=+e.target.value;upd()}})),out,
    h("p",{class:"muted",style:"margin:10px 0 0",text:"설명을 위한 단순한 그림입니다. 실제 시장의 숫자가 아닙니다."}));
  upd();return box});
})();
