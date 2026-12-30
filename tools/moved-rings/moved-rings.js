(async () => {
  // Which focus rings in this file look moved by hand (#6294)? READS ONLY: it sets nothing, makes nothing and deletes nothing.
  // Paste it whole into the console of an open Figma file. How to run it and read it: tools/moved-rings/README.md.
  await figma.loadAllPagesAsync();
  const r1 = (n) => Math.round(n * 100) / 100, moved = [], resized = [], unread = [];
  let variants = 0, rings = 0;
  const pageOf = (n) => { while (n && n.type !== 'PAGE') n = n.parent; return n ? n.name : ''; };
  const look = (variant, box) => {
    for (const n of box.children || []) {
      const out = n.layoutPositioning === 'ABSOLUTE', pins = n.constraints || {};
      // A ring by its name, or by how Prism3 pins one: out of the flow and held to all four edges.
      if (/focus.?ring/i.test(n.name) || (out && pins.horizontal === 'STRETCH' && pins.vertical === 'STRETCH')) {
        rings++;
        const gap = { left: r1(n.x), top: r1(n.y), right: r1(box.width - n.x - n.width), bottom: r1(box.height - n.y - n.height) };
        const set = variant.parent && variant.parent.type === 'COMPONENT_SET' ? variant.parent.name : '';
        const row = { set, variant: variant.name, layer: n.name, ...gap, page: pageOf(variant), id: n.id };
        // Prism3 puts a ring as far from the left edge as from the top, in every version. A pixel is Figma's rounding.
        if (!out || Math.abs(gap.left - gap.top) > 1) moved.push(row);
        else if (Math.max(...Object.values(gap)) - Math.min(...Object.values(gap)) > 1) resized.push(row);
      }
      if (n.type !== 'INSTANCE') look(variant, n);
    }
  };
  for (const c of figma.root.findAllWithCriteria({ types: ['COMPONENT'] })) {
    if (!c.getSharedPluginData('prism3', 'memberStamp')) continue;   // not one Prism3 built
    variants++;
    try { look(c, c); } catch (e) { unread.push(`${c.name}: ${e.message}`); }
  }
  const lines = (l) => l.map((r) => `  ${r.set ? `${r.set} › ` : ''}${r.variant} › ${r.layer}: left ${r.left}, top ${r.top}, right ${r.right}, bottom ${r.bottom} (page ${r.page}, ${r.id})`);
  console.log([
    `${rings} focus rings in ${variants} variants Prism3 built. Nothing was changed.`,
    `LOOK MOVED: ${moved.length}`, ...lines(moved),
    `MAY BE RESIZED: ${resized.length} (left and top match, right or bottom doesn't)`, ...lines(resized),
    ...(unread.length ? [`COULD NOT BE READ: ${unread.length}`, ...unread.map((x) => `  ${x}`)] : []),
    ...(rings ? [] : ['No ring was found, so this says nothing about the file. Is it the right one?']),
  ].join('\n'));
  return { variants, rings, moved, resized, unread };
})();
