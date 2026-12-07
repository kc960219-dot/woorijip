import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const ctx = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const p = await ctx.newPage();
const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.type()+": "+m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
p.on("dialog",d=>d.accept());
// 가짜 claude 런타임: db(메모리) + user + sample
await p.addInitScript(()=>{
  const store={};const subs=[];
  function snap(path){const d=store[path];return {id:path.split("/").pop(),exists:!!d,data:()=>d?JSON.parse(JSON.stringify(d)):undefined,metadata:{fromCache:false}}}
  function colSnap(col){const docs=Object.keys(store).filter(k=>k.startsWith(col+"/")&&k.split("/").length===2).map(k=>snap(k));return {docs,size:docs.length}}
  const db={doc:(path)=>({get:async()=>snap(path),set:async(v)=>{store[path]=JSON.parse(JSON.stringify(v));subs.forEach(s=>s())},delete:async()=>{delete store[path];subs.forEach(s=>s())}}),
    collection:(col)=>({doc:(id)=>db.doc(col+"/"+id),onSnapshot:(next)=>{const f=()=>next(colSnap(col));subs.push(f);setTimeout(f,0);return()=>{}}})};
  window.__store=store;
  window.claude={use:async(n)=>{if(n==="db")return db;if(n==="user")return {id:async()=>"u1"};
    if(n==="sample")return async(prompt)=>({text:prompt.includes("기록을 비판적으로")?'{"assumptions":["수요가 유지된다는 가정"],"counter":["공급 증가 가능성"],"data":["입주물량 카드"]}':prompt.includes("JSON만")?'{"good":"순서를 정확히 짚었어요","gap":"돈이 나가는 시점 언급이 없어요","next":"대출은 언제 실행될까요?","level":2}':"좋은 질문이에요. 이제 레슨으로 돌아가 볼까요?"});return null}};
});
await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(800);
console.log("mode:",await p.evaluate(()=>W.store.mode));
await p.click("text=인선");await p.waitForTimeout(300);
await p.waitForTimeout(900);console.log("prefs saved:",await p.evaluate(()=>JSON.stringify(window.__store["data/users/u1/prefs"])));
// 시장: 카드 추가
await p.click(".tb:has-text('시장')");await p.waitForTimeout(150);
await p.click("text=채우기");
await p.fill("#c-label","월간 아파트 거래량 (서울)");await p.fill("#c-value","6,120");await p.fill("#c-unit","건");await p.fill("#c-asOf","2026-10-31");await p.fill("#c-source","(테스트용 입력값)");
await p.selectOption("#c-status","estimate");await p.click("text=저장");await p.waitForTimeout(300);
await p.screenshot({path:"test/g1-market.png"});
// 기록: 지역
await p.click(".tb:has-text('기록')");await p.click("button:has-text('+ 지역 선택 이유')");await p.waitForTimeout(150);
await p.fill("#f-name","테스트동");await p.fill("#f-who","30대 맞벌이 부부");
await p.click("text=+ 근거 추가").catch(()=>{});
await p.locator("textarea[aria-label='근거 1']").fill("거래량이 늘고 있다");
await p.locator("select[aria-label='연결할 데이터 카드']").first().selectOption({index:1});
await p.screenshot({path:"test/g2-record.png",fullPage:true});
await p.click("button:has-text('코치에게 검토받기')");await p.waitForTimeout(700);
const crit=await p.locator("h3:has-text('점검 결과')").locator("xpath=..").innerText();console.log("crit:",crit.slice(0,400));
console.log("record in db:",await p.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith("records/"))));
// 목록 확인
await p.click("button:has-text('‹ 목록')");await p.waitForTimeout(200);
console.log("list:",(await p.locator(".rec").first().innerText()).replace(/\n/g," | "));
await p.screenshot({path:"test/g3-list.png"});
// 레슨 1-3: 데이터 카드 연결 + AI 피드백
await p.click(".tb:has-text('학습')");await p.waitForTimeout(150);
await p.evaluate(()=>W.go("learn/L/1-3/2"));await p.waitForTimeout(250);
await p.fill("textarea[aria-label='내 답변']","공급이 늘어나거나 금리가 오르면 살 수 있는 사람이 줄어 집값이 안 오를 수 있습니다.");
await p.click("text=코치에게 보내기");await p.waitForTimeout(500);
await p.screenshot({path:"test/g4-lesson13-p3.png",fullPage:true});
console.log("ai fb:",(await p.locator(".good").first().innerText()).slice(0,60));
console.log("card in lesson:",await p.locator(".dcard").first().innerText().then(t=>t.replace(/\n/g," ").slice(0,120)));
// 질문하기
await p.click("summary:has-text('질문하기')");await p.fill("textarea[aria-label='질문']","LTV가 뭐예요?");await p.click("text=질문 보내기");await p.waitForTimeout(500);
console.log("qbox:",await p.evaluate(()=>JSON.stringify(W.store.mem.qbox)));
// 판단/도구
await p.evaluate(()=>W.go("judge"));await p.waitForTimeout(150);await p.screenshot({path:"test/g5-judge.png"});
await p.evaluate(()=>W.go("tools"));await p.waitForTimeout(150);await p.screenshot({path:"test/g6-tools.png",fullPage:true});
await p.evaluate(()=>W.go("tools/settings"));await p.waitForTimeout(150);
await p.click("button:has-text('내보내기')");await p.waitForTimeout(150);
console.log("export len:",await p.locator("textarea[readonly]").inputValue().then(v=>v.length));
console.log("ERRS",errs.join("\n")||"none");
await b.close();
