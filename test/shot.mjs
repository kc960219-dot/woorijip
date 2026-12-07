import { createRequire } from "module"; const require=createRequire(import.meta.url); const { chromium } = require(process.env.PWPATH);
const b = await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--no-sandbox"]});
const out=[];
for(const [w,hh,n] of [[1280,800,"desk"],[820,1100,"tab"],[390,800,"phone"]]){
  const p=await (await b.newContext({viewport:{width:w,height:hh}})).newPage();const errs=[];p.on("pageerror",e=>errs.push(e.message));
  await p.goto("file:///home/claude/woorijip/dist/index.html");await p.waitForTimeout(400);await p.click("text=찬");
  for(const r of ["learn","learn/L/0-3/0","records"]){await p.evaluate(x=>W.go(x),r);await p.waitForTimeout(150);
    const o=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,iw:innerWidth}));
    await p.screenshot({path:`test/${n}-${r.replace(/\//g,"_")}.png`});out.push(n+" "+r+" "+(o.sw>o.iw?"OVERFLOW":"ok"))}
  if(errs.length)out.push("ERR "+errs.join("|"));await p.close()}
console.log(out.join("\n"));await b.close();
