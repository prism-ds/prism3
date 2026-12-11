---
engine: patch
---
`lint-materialization-renames.ts` now reads a pull request into a branch other than `main` that merges `main` in
from the newest `main` it carries, as `lint-emission-version.ts` and `lint-executor-reach.ts` already do (#4850,
#3833). Read from the branch's merge base, such a refresh judged `main`'s own emission moves again; a span holding a
brand rename and a brand deletion paired files across brands and stopped the gate at CANNOT RUN. An ordinary pull
request into the branch, and every pull request into `main`, keeps its merge base. Gates only; no committed artifact
moves.
