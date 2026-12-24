#!/bin/bash
# mutate.sh <worktree> <build.sh> <sections> <file> <find> <replace>: break it, build both, show what fails, restore
cd $1/apps/studio; python3 - "$4" "$5" "$6" <<'P'
import sys; p,a,b=sys.argv[1:]; s=open(p).read(); assert a in s,a; open(p,'w').write(s.replace(a,b,1))
P
bash $2; echo "== $5"; CHROME_SECTIONS=$3 timeout 75 node test-chrome.mjs 2>&1 | grep -a "✗" | head -2 | cut -c1-280; git checkout -q -- src
