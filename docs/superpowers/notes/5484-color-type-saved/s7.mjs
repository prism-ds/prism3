export const scene=async({p,go,shot})=>{
 await go('color','fills');await shot('fills');
 const f=(n)=>p.locator('[data-p3="section-fold"]').nth(n);
 await f(3).click();await f(3).evaluate(n=>n.closest('.p3-lsec').scrollIntoView({block:'start'}));await shot('open');
 await go('color','interactive');await shot('interactive');
 await p.locator('[data-p3="all-colors"]').evaluate(n=>n.scrollIntoView({block:'start'}));await shot('sets');};
