import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const p = await (await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2})).newPage();const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(500);await p.click("text=찬");
for(const id of ["0-4","0-5","0-6","0-7"])for(const k of [0,1,2]){await p.evaluate(x=>W.go(x),`learn/L/${id}/${k}`);await p.waitForTimeout(120);
  const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth,t:document.body.innerText.length}));console.log(id,k,o.sw>o.iw?"OVERFLOW":"ok",o.t)}
await p.evaluate(()=>W.go("learn/L/0-6/0"));await p.waitForTimeout(150);
const cases=["금리","공급","수요","심리"];
for(let i=0;i<4;i++){await p.locator(".pill").nth(i*4+i).click();await p.waitForTimeout(30)}
console.log("sort:",(await p.locator(".good").last().innerText()).slice(0,20));
await p.screenshot({path:"test/j1-lever.png"});
console.log("ERRS",errs.join("\n")||"none");await b.close();
