## (2026-12-21) — A nested instance's overridden paint leaves out its bound opacity (#4558)

`ownSignature` now takes the lean signature, so a bound paint's opacity reads as 1 there, as `tint` already did for the
member's own nodes (#3527). `instSignature` is built from `ownSignature`, so `inst` follows, and `inst` is what
`baselineDiff` compares first for an instance.

The defect was latent: #4558 (from the #3569 audit) records that no def draws such a paint. No record version moved:
the hash of a paint at opacity 1, or of an unbound paint, is unchanged. A record written earlier over a bound override
paint below 1 would read as edited against the new hash until it is captured again. The other limit is `tint`'s:
an opacity set by hand on a bound override paint is not seen.

No executor file changed, so no `EXECUTOR_REVISION` bump: `member-baseline.ts` is exempt, its format carries its own `v`.
