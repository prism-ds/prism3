/** Copy text, for the web Studio and for a Figma plugin's iframe, which may refuse the async clipboard: then a selected
 *  textarea and `execCommand('copy')`, with focus handed back to the control that had it. Whether it was copied. The one
 *  copy route (#5585): Activity, the problem report and the color previews' copy buttons call it. */
export const copyText = async (text: string): Promise<boolean> => {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the iframe refused it: try the textarea */ }
  const had = document.activeElement as HTMLElement | null;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let done = false;
  try { done = document.execCommand('copy'); } catch { done = false; }
  ta.remove();
  had?.focus?.({ preventScroll: true });
  return done;
};
