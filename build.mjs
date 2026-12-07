import fs from "fs";
const r=p=>fs.readFileSync("src/"+p,"utf8");
const lessons=fs.readdirSync("src/content/lessons").filter(f=>f.endsWith(".js")).sort().map(f=>r("content/lessons/"+f));
const js=[r("js/core.js"),r("content/curriculum.js"),r("js/kit.js"),r("js/kit-more.js"),r("js/learn.js"),r("content/records.js"),r("js/records.js"),r("js/panels.js"),...lessons,"W.boot();"].join("\n;\n");
if(/<\/script/i.test(js)) throw new Error("script 종료 태그가 코드에 있음");
const css=r("css/base.css")+"\n"+r("css/extra.css")+"\n"+r("css/design.css");
let html=r("shell.html").replace("/*CSS*/",()=>css).replace("/*JS*/",()=>js);
fs.mkdirSync("dist",{recursive:true});fs.writeFileSync("dist/index.html",html);
console.log("built",html.length,"bytes");
