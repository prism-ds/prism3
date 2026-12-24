const pick=async(p,row,step)=>{await p.locator(row).click();await p.locator(`[data-p3="step-picker-step"][data-step="${step}"]`).click();};
export const scene=async({p,go,shot})=>{
 await go('color','fills');await pick(p,'[data-p3="fill-pick"][data-role="text.secondary"]','300');await p.locator('[data-p3="step-picker-close"]').click();await pick(p,'[data-p3="surface-base-pick"]','025');await p.locator('[data-p3="step-picker-close"]').click();
 await p.evaluate(()=>document.querySelector('[data-p3="fills-levers"]').scrollIntoView({block:'start'}));await shot('page');
 await p.locator('[data-p3="fill-pick"][data-role="text.secondary"]').click();await p.locator('[data-p3="fill-row-text-secondary"]').evaluate(n=>n.scrollIntoView({block:'start'}));await shot('row');await p.locator('[data-p3="step-picker-close"]').click();
 await p.locator('[data-p3="changed-filter-changed"]').click();await shot('filter');};
