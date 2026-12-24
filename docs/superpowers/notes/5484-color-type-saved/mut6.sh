O=/tmp/claude-0/s/202772721487/scratchpad; W=/tmp/p3-ct6; C=src/domains/color-contrast.ts
$O/mutate.sh $W $O/b6.sh 5484-fix $C "edit(key, () => set.write(undefined));
        (root" "edit(key, () => {});
        (root"
$O/mutate.sh $W $O/b6.sh 5484-fix $C "parts.push(fold, how);" "parts.splice(1, 0, fold, how);"
$O/mutate.sh $W $O/b6.sh 5484-fix $C "let howOpen = false;" "let howOpen = true;"
cd $W/apps/studio; F=src/state/contrast-fixes.ts
n(){ python3 - "$1" "$2" <<'P'
import sys; a,b=sys.argv[1:]; p='src/state/contrast-fixes.ts'; s=open(p).read(); assert a in s; open(p,'w').write(s.replace(a,b,1))
P
echo "== $1"; npx tsx test-fills-input.ts 2>&1 | grep "✗" | head -2 | cut -c1-250; git checkout -q -- src; }
n "const cause = causeOf(c), set" "const cause = c.role, set"
n "if (!still.has(c.role)) moved.set(c.role, role)" "void still"
bash $O/b6.sh; git status --short
