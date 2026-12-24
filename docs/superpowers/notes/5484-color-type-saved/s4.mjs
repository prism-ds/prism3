export const scene=async({p,go,shot,w})=>{const one=w<820;await go('color','fills');if(one)await p.locator('[data-p3="pane-toggle-preview"]').click();await p.waitForTimeout(300);
 const sel=p.locator('[data-p3="mode-select"]');if(await sel.isVisible().catch(()=>false))await sel.selectOption('dark');else await p.locator('[data-p3="mode-option"][data-mode="dark"]').click();
 if(one)await p.locator('[data-p3="pane-toggle-settings"]').click();await shot('color');await go('type');await shot('type');await go('color','palettes');await shot('palettes');};
