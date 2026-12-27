## (2026-12-24) — Usage panels wait until a new example shows its component (#4900)

**What was wrong.** On a first run, Tag's usage panel showed a Badge. #4935 waited until a new `_Doc-block` instance listed its Specimen property. On the owner's Mac the property was then listed and set, and the example still showed the template's Badge (JOB 133).

**What it waits for now.** A probe is set to another component, and the wait ends once its `specimen` layer is an instance of that component. Reading the property back proves nothing, because it holds the new value either way. After the wait, each example drawn is read the same way, and one that didn't change is named in the run (DRAFT wording). Before, a wrong example passed as right.

**Inferred, not measured.** That the layer follows late rather than never comes from two Mac runs. If it never follows, the wait ends after half a second and the panel says so, which is new.

**Why now.** The issue was on hold until the new look for Docs was decided. It was, on #4488: the Usage sheets place the real component and swap nothing. They have no date, so this mends the panels until then. The same wait is needed by any template that is built and swapped in one run.
