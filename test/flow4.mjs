import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const ctx = await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2});
const p = await ctx.newPage();const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(500);await p.click("text=찬");
for(const r of ["learn/L/0-2/0","learn/L/0-2/1","learn/L/0-2/2","learn/L/0-3/0","learn/L/0-3/1","learn/L/0-3/2"]){
  await p.evaluate(x=>W.go(x),r);await p.waitForTimeout(150);
  const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
  console.log(r,o.sw>o.iw?"OVERFLOW "+o.sw:"ok");
}
await p.evaluate(()=>W.go("learn/L/0-2/0"));await p.waitForTimeout(200);
for(let i=0;i<8;i++){await p.locator(".pill:has-text('처음 들어봄')").nth(i).click();await p.waitForTimeout(40)}
console.log("map:",(await p.locator(".good").last().innerText()).slice(0,40));
await p.screenshot({path:"test/i1-selfmap.png",fullPage:true});
await p.evaluate(()=>W.go("learn/L/0-3/0"));await p.waitForTimeout(200);
await p.locator("input[aria-label='전세가율 (전세금 ÷ 집값)']").fill("90");await p.waitForTimeout(100);
console.log("gap:",await p.locator(".note").first().innerText());
await p.screenshot({path:"test/i2-threeways.png",fullPage:true});
await p.evaluate(()=>W.go("learn/L/0-3/1"));await p.waitForTimeout(200);
await p.click("button:has-text('전세금이 집값에 가깝다')");await p.waitForTimeout(100);
console.log("mcq2:",(await p.locator(".good").last().innerText()).slice(0,30));
console.log("ERRS",errs.join("\n")||"none");await b.close();
