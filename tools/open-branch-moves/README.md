# tools/open-branch-moves/

One script for each change that gave a shared file a new layout, named for its issue. It carries what an open branch wrote
in the old layout into the new one, so nobody does it by hand.

```bash
git fetch origin main
git merge --no-commit --no-ff origin/main            # may stop on a conflict; that is expected
node tools/open-branch-moves/<issue>.mjs             # the merge brings the script in
git diff --cached                                    # read it, settle anything else in conflict, then commit
```

Each script reads the branch's own changes from git, writes them in the new layout, stages them and prints what it did.
It changes nothing else and never commits. What it can't carry over it names, and exits 1.

No gate: a script here is run by hand once per branch, and the gates on the files it writes check the result. Delete one
when no open branch is older than its change.
