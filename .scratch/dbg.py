p='apps/studio/test-chrome.mjs'; s=open(p).read()
a="""    else if (m?.type === 'update-check-request') {
      H.checks++;"""
assert a in s
s=s.replace(a,a+"""
      (H.log ??= []).push([performance.now() | 0, 'check', m.input?.id ?? null, m.defs, H.brand, H.seq, !!document.querySelector('[data-p3="update-receipt"]'), !!document.querySelector('[data-p3="brand-moved-dialog"]'), window.__saved ?? 0]);""")
b="""    step = 'the count';
    await page.waitForFunction(() => /Up to date/"""
assert b in s
s=s.replace(b,"""    if (issue === '#6738') console.error('DBG', JSON.stringify(await page.evaluate(() => window.__h.log)));
"""+b)
open(p,'w').write(s)
