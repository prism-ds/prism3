## (2026-12-30) — TokenPress: only the variables in a cycle are reported as circular (#6250)

`validateAliasCycles` returned on finding a cycle before taking the node off the recursion stack, so a later walk that
reached one of those nodes reported a second, false cycle. The node now comes off the stack on both ways out.

The same message could also name a variable outside the loop: when the walk started there (`c → a → b → a`), the whole
path was printed. It is now cut at the repeated node. The issue asked only for the first; the second is the same wrong
report reached in a different order.

Not changed: the walk still stops at the first cycle through a node, so a second cycle sharing a node can wait for the
next scan. The export is blocked either way.
