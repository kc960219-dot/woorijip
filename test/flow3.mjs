import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const ctx = await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2});
const p = await ctx.newPage();const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(500);await p.click("text=찬");
for(const r of ["learn/L/1-3/0","learn/L/1-3/1","learn/L/1-3/2","learn/L/0-1/0","records","market","judge","tools","tools/qbox","learn/preview/5-2"]){
  await p.evaluate(x=>W.go(x),r);await p.waitForTimeout(150);
  const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(r,o.sw>o.iw?"OVERFLOW "+o.sw:"ok");
}
await p.evaluate(()=>W.go("learn/L/1-3/0"));await p.waitForTimeout(200);
await p.locator("input[aria-label='LTV']").fill("60");await p.waitForTimeout(100);
console.log("count:",await p.locator(".big").innerText());
await p.click("button:has-text('2배 안팎')");await p.waitForTimeout(100);
await p.screenshot({path:"test/h1-dots.png"});
console.log("ERRS",errs.join("\n")||"none");await b.close();
