## (2026-12-31) — The History chrome checks start on a fixed day (#7007)

Section 5198-S5 dated its runs from the wall clock. On December 31 UTC, "a day later" is the next year, History adds the
year to older dates, and #4560's check failed on every branch. The section's pages now start their clocks on one fixed
day, as `pinPageDay` does elsewhere. No product code changes.
