const {chromium}=require('playwright');const path=require('path');const OUT=require('fs').mkdtempSync(path.join(require('os').tmpdir(),'toast-'));const U='file://'+path.join(__dirname,'page.html');
let fail=0,n=0;const ok=(c,l)=>{n++;if(!c)fail++;console.log(`  ${c?'✓':'✗'} ${l}`)};
const vp={400:[375,400],375:[375,667],1280:[1280,800]};
const CASES=[[400,'bottom','fill',true],[375,'bottom','fill',false],[375,'bottom','stacked',true],[375,'center','inline',false],[375,'center','inline',true],[375,'full','fill',true],[1280,'bottom','inline',false],[1280,'center','inline',true],[1280,'end','inline',true]];
const state=()=>{const R=e=>{const r=e.getBoundingClientRect();return{x:r.left,y:r.top,r:r.right,b:r.bottom}};const t=document.querySelector('.toast'),d=document.querySelector('dialog');const tr=R(t);
 const over=[...d.querySelectorAll('.foot .btn')].map(b=>{const r=R(b);const cx=(r.x+r.r)/2,cy=(r.y+r.b)/2;return{name:b.textContent,covered:Math.max(0,Math.min(tr.r,r.r)-Math.max(tr.x,r.x))>0?Math.max(0,Math.min(tr.b,r.b)-Math.max(tr.y,r.y)):0,hit:document.elementFromPoint(cx,cy)===b}});
 const top=document.elementFromPoint((tr.x+tr.r)/2-60,(tr.y+tr.b)/2);return{toast:tr,foot:R(d.querySelector('.foot')),over,onTop:!!top?.closest('.toast'),lift:getComputedStyle(t.closest('.toasts')).getPropertyValue('--lift')}};
const ax=async(page)=>{const c=await page.context().newCDPSession(page);const {nodes}=await c.send('Accessibility.getFullAXTree');await c.detach();const live=nodes.filter(x=>!x.ignored);const by=new Map(nodes.map(x=>[x.nodeId,x]));
 const inDialog=x=>{for(let p=x;p;p=by.get(p.parentId))if(p.role?.value==='dialog')return true;return false};const f=(r,nm)=>live.find(x=>x.role?.value===r&&(nm===undefined||x.name?.value===nm));
 const st=live.filter(x=>x.role?.value==='status');return{status:st.map(x=>({live:x.properties?.find(p=>p.name==='live')?.value.value,inDialog:inDialog(x)})),text:!!live.find(x=>x.role?.value==='StaticText'&&x.name?.value==='Address saved'),undo:!!f('button','Undo'),dismiss:!!f('button','Dismiss'),landmark:!!f('region','Notifications')}};
(async()=>{const b=await chromium.launch();const only=process.argv[2];
for(const [w,pl,ft,tall] of CASES.filter((_,i)=>only===undefined||i%3===+only)){const name=`${w} ${pl}${tall?' long':''}`;console.log(name);
 const ctx=await b.newContext({viewport:{width:vp[w][0],height:vp[w][1]},deviceScaleFactor:2});
 const start=async(q)=>{const p=await ctx.newPage();await p.goto(U+q);await p.evaluate(o=>open_(o),{placement:pl,footer:ft,tall});await p.evaluate(()=>toast('Address saved'));await p.waitForSelector('.toast');await p.waitForTimeout(60);return p};
 const today=await start('?clears=0');const a=await today.evaluate(state);console.log('    today: covered px',JSON.stringify(a.over));await today.screenshot({path:path.join(OUT,`${w}-${pl}${tall?'-long':''}-today.png`)});await today.close();
 const p=await start('');const s=await p.evaluate(state);const usualOverlap=a.toast.y<a.foot.b&&a.toast.b>a.foot.y&&a.toast.x<a.foot.r&&a.toast.r>a.foot.x;
 await p.screenshot({path:path.join(OUT,`${w}-${pl}${tall?'-long':''}-clears.png`)});
 if(w===400)ok(s.lift==='0px'&&s.toast.y===a.toast.y,'a window 480px tall or less: the footer scrolls, so the toast stays in its usual place');else ok(s.over.every(o=>o.covered===0&&o.hit),`no footer button is covered, and a press at each center lands on it (${JSON.stringify(s.over)})`);
 if(w!==400)ok(s.toast.x===a.toast.x&&(usualOverlap?s.toast.b<=s.foot.y:s.toast.y===a.toast.y)&&s.toast.y>=0,`${usualOverlap?'raised above the footer':'in its usual place'}, same corner (toast ${Math.round(s.toast.y)}-${Math.round(s.toast.b)}, footer from ${Math.round(s.foot.y)}, was ${Math.round(a.toast.y)}-${Math.round(a.toast.b)})`);
 ok(s.onTop,'drawn above the scrim and the panel');
 const t=await ax(p);ok(t.status.length===1&&t.status[0].inDialog&&t.status[0].live==='polite'&&t.text&&t.undo&&t.dismiss&&t.landmark,`accessibility tree: ${JSON.stringify(t)}`);
 // keyboard
 await p.focus('#f1');await p.keyboard.press('F6');const f6=await p.evaluate(()=>document.activeElement.textContent);await p.keyboard.press('Tab');const tab=await p.evaluate(()=>document.activeElement.ariaLabel);await p.keyboard.press('Escape');
 const e=await p.evaluate(()=>[document.activeElement.id,tops.length,!!showingToast]);ok(f6==='Undo'&&tab==='Dismiss'&&e[0]==='f1'&&e[1]===1&&e[2],`F6 → ${f6}, Tab → ${tab}, Escape → ${e[0]}, dialog still open`);
 await p.evaluate(()=>[...document.querySelectorAll('.foot .btn')].at(-1).focus());await p.keyboard.press('Tab');ok(await p.evaluate(()=>document.activeElement.textContent)==='Undo','Tab from the last footer button also reaches the toast');
 await p.keyboard.press('Enter');ok(await p.evaluate(()=>log.includes('action')&&tops.length===1&&!showingToast),'Enter on the action runs it; the dialog stays open');
 // pointer
 await p.evaluate(()=>toast('Address saved'));await p.waitForSelector('.toast');await p.waitForTimeout(40);const box=await p.locator('.toast .x').boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2);ok(await p.evaluate(()=>log.at(-1)==='closed:dismiss'&&tops.length===1),'a press on Dismiss closes the toast and not the dialog');
 const lifted=await p.evaluate(()=>document.querySelector('dialog .toasts').style.getPropertyValue('--lift'));ok(lifted==='0px','with no toast the region is back at its usual place');
 // focus not obscured, in the body and in the footer
 const count=tall?14:2;const covers=()=>p.evaluate(()=>{const r=document.activeElement.getBoundingClientRect(),t=document.querySelector('.toast').getBoundingClientRect();return t.left<r.right&&t.right>r.left?Math.round(Math.max(0,Math.min(t.bottom,r.bottom)-Math.max(t.top,r.top))):0});
 await p.focus('#f'+count);const h0=await p.evaluate(()=>document.querySelector('.panel').offsetHeight);await p.evaluate(()=>toast('Address saved'));await p.waitForSelector('.toast');await p.waitForTimeout(40);
 ok(await covers()===0,'a toast that arrives while the last field has focus leaves it clear');ok(await p.evaluate(()=>document.querySelector('.panel').offsetHeight)===h0,'the panel keeps its height');
 const bad=[];for(let i=1;i<=count;i++){await p.focus('#f'+i);const c=await covers();if(c)bad.push(['f'+i,c])}for(let i=0;i<await p.locator('.foot .btn').count();i++){await p.locator('.foot .btn').nth(i).focus();const c=await covers();if(c)bad.push(['foot'+i,c])}
 ok(!bad.length,`each control in the dialog is clear of the toast when it has focus (${JSON.stringify(bad)})`);
 // footer grows
 if(w!==400&&(ft==='fill'||ft==='inline')){await p.evaluate(()=>{const f=document.querySelector('.foot');f.className='foot stacked';});await p.waitForTimeout(60);const g=await p.evaluate(state);ok(g.over.every(o=>!o.covered&&o.hit),`the footer grows and the toast still clears it (${JSON.stringify(g.over.map(o=>o.covered))})`);}
 // close: the toast goes on
 await p.focus('#f1');await p.keyboard.press('Escape');await p.waitForTimeout(40);const c=await p.evaluate(()=>[tops.length,!!document.querySelector('#page-region .toast'),document.querySelector('#page-region').style.getPropertyValue('--lift'),document.querySelectorAll('.toast').length]);const t2=await ax(p);ok(c[0]===0&&c[1]&&c[3]===1&&(c[2]==='0px'||!c[2])&&t2.text&&t2.undo,`closing the dialog keeps the toast, in the page's region at its usual place, still exposed (${JSON.stringify(c)})`);
 await p.close();
 // the control: a region outside the dialog
 if(pl==='bottom'&&!tall){const o=await start('?outside=1&clears=1');const so=await o.evaluate(state),t=await ax(o);const bx=await o.locator('.toast .act').boundingBox();await o.mouse.click(bx.x+5,bx.y+bx.height/2);const act=await o.evaluate(()=>log.includes('action'));await o.focus('#f1');await o.evaluate(()=>document.querySelector('.toast')&&0);await o.keyboard.press('F6');const fo=await o.evaluate(()=>document.activeElement.id||document.activeElement.textContent);
   ok(!t.text&&!t.undo&&!act&&fo!=='Undo',`control, a region outside the dialog: seen but silent and dead (${JSON.stringify(t)}, action pressed ${act}, F6 left focus on ${fo}, top ${so.onTop})`);await o.close()}
 await ctx.close();}
await b.close();console.log(`${n-fail}/${n} passed`);process.exit(fail?1:0)})();
