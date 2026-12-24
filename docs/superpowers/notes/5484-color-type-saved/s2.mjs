export const scene=async({p,go,shot})=>{
 await go('color','interactive');const q='[data-p3="int-pick"][data-role="interactive.primary.text.hover"]';await p.locator(q).click();await p.locator('[data-p3="token-line"]').evaluate(n=>n.scrollIntoView({block:'end'}));await shot('row-open');
 await go('color','fills');await p.locator('[data-p3="scrim-row"]').evaluate(n=>n.scrollIntoView({block:'center'}));await p.locator('[data-p3="scrim-row"] [data-p3="lever-info"]').click();await shot('read-only');
 await go('type');await p.locator('[data-p3="type-size-desktop"][data-group="title"][data-variant="xl"]').click();await p.locator('[data-p3="token-line"]').evaluate(n=>n.scrollIntoView({block:'end'}));await p.locator('[data-p3="token-copy"]').click();await shot('type-open');};
