## (2027-01-01) — Three more approved fixes that keep what a person did land as one, at one executor revision (#7101, #7103, #7104, #7105, #7144)

**What changed.** #7147, #7157 and #7159 land together at `EXECUTOR_REVISION` 143. Each keeps its own entry here; nothing is added beyond the three.

**Where they meet.** Hardly anywhere. All three ask whose a thing is, each of a different thing: a variant Prism3 adopted, a mode or a variable, a page's header. `update-plan.ts` is the one source file two of them change, in different functions. So there is no test over all three, and the suites each names were run on the merge. One arm is added, from the last review of #7147: a link to a person's own property, by a name Prism3 once used, in a set whose own property of Prism3's they deleted. Only the set's record can say whose that is, and no test asked it.
