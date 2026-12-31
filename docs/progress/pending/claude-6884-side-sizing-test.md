## (2026-12-31) — A resize inside a placed instance: already kept since #6899, now with its missing tests (#6884)

**What changed.** Tests only. `test-merge-keeps.ts` gains five cases: a placed instance that fills across with a height set by hand, and a nested component somebody
resized, pinned to both sides or scaling, where Figma takes the size and where it refuses it.

**Why / what a diff cannot show.** #6884 was filed from the review of #6860, and #6899 (for #6883) fixed both of its losses under the other number, so the issue stayed open.
Checked on `main` at `c20ee7e` by putting each old rule back:
- A pinned or scaling side let go, as before #6899: 17 of the suite's cases fail, and now the four `nested/…` ones. The suite had used a rectangle for the layer inside. The issue is about a component.
- The sizes of what is in a slot left out: `slot size/dropped` fails.
- **The test gap was half closed.** Reading the horizontal sizing for both sides already failed one case, for a set that is combined, where a hugging height stopped hugging. The loss the issue names,
  a height set by hand gone on a merge, still passed. `size/fills across` covers it: with the mutation the height goes from 90 to 20.

**Not measured in Figma.** The suite's instance drops every override on a swap, the worst Figma's typings allow.
