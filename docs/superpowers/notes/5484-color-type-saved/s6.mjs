const pick=async(p,row,step)=>{await p.locator(row).click();await p.locator(`[data-p3="step-picker-step"][data-step="${step}"]`).click();};
const top=(p)=>p.evaluate(()=>{const q=document.querySelector('[data-p3="contrast-failing"]');q.scrollIntoView({block:'start'});});
export const scene=async({p,go,shot})=>{
 await go('color','contrast');await shot('pass');
 await go('color','fills');await pick(p,'[data-p3="fill-pick"][data-role="text.secondary"]','300');await p.locator('[data-p3="step-picker-close"]').click();
 await go('color','interactive');await pick(p,'.p3-pick[data-role="interactive.primary.fill.hover"]','350');await p.locator('[data-p3="step-picker-close"]').click();
 await go('color','contrast');await top(p);await shot('failing');
 await p.locator('[data-p3="contrast-fix-choose"]').first().click();await top(p);await shot('shades');
 await p.locator('[data-p3="contrast-fix-choose"]').first().click();await p.locator('[data-p3="contrast-how-toggle"]').click();await p.locator('[data-p3="contrast-how-toggle"]').evaluate(n=>n.scrollIntoView({block:'start'}));await shot('how');};
