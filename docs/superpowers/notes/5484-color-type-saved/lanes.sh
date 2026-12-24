#!/bin/bash
# lanes.sh <worktree> <outdir>: the whole chrome suite, six lanes side by side
cd $1/apps/studio; for s in 1 2 3; do for l in a b; do CHROME_SHARD=$s CHROME_LANE=$l node test-chrome.mjs > $2/$s$l.txt 2>&1 & done; done; wait; grep -h "✗\|assertions passed" $2/*.txt | cut -c1-500
