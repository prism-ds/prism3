// node shots.mjs <outdir> <scene.mjs>: each scene at 1280/760/380, light/dark, web/plugin.
import { createServer } from 'node:http'; import { readFileSync, mkdirSync } from 'node:fs'; import { join, extname, resolve } from 'node:path';
import { createRequire } from 'node:module';
const ROOT=process.env.P3||'/tmp/p3-ct', S=ROOT+'/apps/studio', { chromium } = createRequire(S+'/x.js')('playwright');
const [out, scenePath]=process.argv.slice(2); mkdirSync(out,{recursive:true}); const { scene } = await import(resolve(scenePath));
const M={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css'};
const src=readFileSync(S+'/test-chrome.mjs','utf8');
const FIGMA=(0,eval)('('+/^const FIGMA = (\{[\s\S]*?\n\});/m.exec(src)[1]+')');
const themed=(t,h)=>h.replace(/<html([^>]*)>/,`<html$1 class="${FIGMA[t].cls}">`).replace(/<head>/,`<head><style>:root{${Object.entries(FIGMA[t].vars).map(([k,v])=>`${k}:${v}`).join(';')}}</style>`);
const srv=createServer((q,r)=>{const u=new URL(q.url,'http://x');try{let b=readFileSync(u.pathname==='/plugin'?ROOT+'/apps/plugin/dist/ui.html':join(S,u.pathname));if(u.pathname==='/plugin')b=themed(u.searchParams.get('f'),String(b));r.writeHead(200,{'content-type':u.pathname==='/plugin'?M['.html']:M[extname(u.pathname)]??'application/octet-stream'});r.end(b)}catch{r.writeHead(404);r.end()}});
await new Promise(r=>srv.listen(0,r)); const O='http://127.0.0.1:'+srv.address().port; const b=await chromium.launch();
const one=async(host,w,theme)=>{const c=await b.newContext({viewport:{width:w,height:host==='figma'?640:900},colorScheme:theme,deviceScaleFactor:2});const p=await c.newPage();p.setDefaultTimeout(8000);
 await p.goto(O+(host==='web'?'/index.html?p3-test-hooks':'/plugin?f='+theme)); if(host==='figma')await p.evaluate(()=>window.postMessage({pluginMessage:{type:'restore-input-empty'}},'*'));
 await p.locator('[data-p3="start-example"]').filter({hasText:'prism3'}).click(); await p.waitForSelector('[data-p3="palettes-levers"]');
 const go=async(tab,sub)=>{const sel=p.locator('[data-p3="tab-select"]');if(await sel.isVisible().catch(()=>false))await sel.selectOption(tab);else await p.locator(`[data-p3="tab-${tab}"]`).click();if(sub)await p.locator(`[data-p3="color-sub-${sub}"]`).click();};
 await scene({p,go,host,w,theme,shot:async(n,o={})=>{await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}-${host}-${w}-${theme}.png`,...o});}});await c.close();};
const jobs=[];for(const h of ['web','figma'])for(const w of [1280,760,380])for(const t of ['light','dark'])jobs.push([h,w,t]);
await Promise.all([0,1,2,3].map(async()=>{let j;while((j=jobs.shift()))await one(...j).catch(e=>console.log(j.join(),e.message.slice(0,300)));}));
await b.close();srv.close();
