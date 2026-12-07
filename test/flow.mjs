import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const ctx = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const p = await ctx.newPage();
const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.type()+": "+m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
p.on("dialog",d=>d.accept());
await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(600);
await p.click("text=찬");await p.waitForTimeout(200);
// lesson 0-1
await p.click("text=시작하기");await p.waitForTimeout(300);
await p.screenshot({path:"test/f1-lesson01.png"});
// order widget: click items in correct order (texts)
const items=["살 곳과 쓸 수 있는 돈의 기준 정하기","매물을 보러 다니며 비교하기(임장)","계약서를 쓰고 계약금 내기","남은 돈(잔금)을 내고 내 이름으로 등기하기","이사 들어가기"];
// first wrong attempt: reverse
for(const t of [...items].reverse()){await p.click(`.ord button:has-text("${t}")`)}
await p.waitForTimeout(100);await p.screenshot({path:"test/f2-order-wrong.png"});
console.log("wrong note:",await p.locator(".note").first().innerText().catch(()=>"-"));
await p.click("text=처음부터 다시");
for(const t of items){await p.click(`.ord button:has-text("${t}")`)}
await p.waitForTimeout(100);
console.log("solved:",await p.locator(".good").first().innerText());
await p.screenshot({path:"test/f3-order-ok.png"});
await p.click("text=다음 조각");await p.waitForTimeout(200);
await p.click(".opt:has-text('계약금(집값의 일부)')");
console.log("mcq:",(await p.locator(".good").first().innerText()).slice(0,60));
await p.screenshot({path:"test/f4-check.png"});
await p.click("text=다음 조각");await p.waitForTimeout(200);
await p.fill("textarea[aria-label='내 답변']","먼저 살 곳과 예산을 정하고, 집을 보러 다니다가 계약서를 쓰고 계약금을 냅니다. 마지막에 잔금 내고 등기합니다.");
await p.click("text=코치에게 보내기");await p.waitForTimeout(500);
console.log("fb:",(await p.locator("textarea[aria-label='내 답변']").locator("xpath=following::div[contains(@class,'note') or contains(@class,'good')][1]").innerText()).slice(0,120));
await p.screenshot({path:"test/f5-teach.png",fullPage:true});
await p.click("text=레슨 끝내기");await p.waitForTimeout(200);
await p.screenshot({path:"test/f6-done.png"});
console.log("done text:",(await p.locator("main").innerText()).slice(0,200));
console.log("ERRS",errs.join("\n")||"none");
await b.close();
