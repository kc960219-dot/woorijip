import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH||"playwright");
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const ctx = await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const p = await ctx.newPage();
const errs=[];p.on("console",m=>{if(["error","warning"].includes(m.type()))errs.push(m.type()+": "+m.text())});p.on("pageerror",e=>errs.push("PAGEERR: "+e.message));
await p.goto("file:///home/claude/woorijip/dist/index.html");
await p.waitForTimeout(800);
const info=await p.evaluate(()=>({cur:W.CUR.length,plan:W.PLAN.length,el:W.ELECTIVES.length,core:W.CUR.filter(c=>!c.e).length,lessons:Object.keys(W.lessons),feats:W.features.map(f=>f.id),
  planDup:W.PLAN.length-new Set(W.PLAN).size, missingInPlan:W.CUR.filter(c=>!c.e&&!W.PLAN.includes(c.id)).map(c=>c.id), extraInPlan:W.PLAN.filter(i=>!W.CURBY[i])}));
console.log(JSON.stringify(info));
await p.screenshot({path:"test/s1-who.png"});
await p.click("text=찬");await p.waitForTimeout(300);
await p.screenshot({path:"test/s2-home.png",fullPage:true});
console.log("ERRS",errs.join("\n")||"none");
await b.close();
