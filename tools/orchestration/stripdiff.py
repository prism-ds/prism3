#!/usr/bin/env python3
"""stripdiff.py — reads `git diff -U0` on stdin; says whether it is only DRAFT-marker removals.

Prints "OK <n>" (n = lines that lost a marker) or "BAD <reason>". Used by stripcheck.sh.

How DRAFT markers are written in this repo (#5316 / PR #5354 is the worked case): the literal
`DRAFT (#<issue>)`, in three shapes —
  code:      `stmt; // DRAFT (#N)`            trailing line comment
  comment:   `// DRAFT (#N): the words...`    prefix of a comment (also `/** DRAFT (#N): ... */`)
  markdown:  `text <!-- DRAFT (#N) -->`       inline HTML comment
A strip removes exactly the marker (one space before a trailing one, one after a `:` prefix). A line
that holds nothing but a marker may be deleted. Anything else — any other changed character, a new
or deleted file, a mode change, a binary — is BAD, so the lane falls back to a reviewer.
"""
import re, sys

TRAIL = re.compile(r' ?// DRAFT \(#\d+\) *$')
PREFIX = re.compile(r'DRAFT \(#\d+\): ?')
HTML = re.compile(r' ?<!-- DRAFT \(#\d+\) -->')
ONLY = re.compile(r'^\s*(//|/\*\*?|\*|#|<!--)?\s*DRAFT \(#\d+\):?\s*(\*/|-->)?\s*$')
HEADER_BAD = re.compile(r'^(new file mode|deleted file mode|old mode|new mode|rename |copy |similarity |Binary files|GIT binary patch)')


def strip(line):
    return PREFIX.sub('', HTML.sub('', TRAIL.sub('', line)))


def main():
    minus, plus, where, n = [], [], '?', 0
    noeol, last = {'-': False, '+': False}, None

    def flush():
        nonlocal minus, plus, n, noeol, last
        want = []
        for m in minus:
            s = strip(m)
            if s != m and ONLY.match(m):
                n += 1
                continue
            if s != m:
                n += 1
            want.append(s)
        got = plus
        ok = len(want) == len(got) and all(w == g or w.rstrip() == g for w, g in zip(want, got))
        ok = ok and noeol['-'] == noeol['+']
        minus, plus, noeol, last = [], [], {'-': False, '+': False}, None
        return ok

    for raw in sys.stdin.read().split('\n'):
        if raw.startswith('diff --git'):
            if not flush(): return bad(where)
            where = raw.split(' b/', 1)[-1]
        elif HEADER_BAD.match(raw):
            return bad(where, 'file added, deleted, renamed, mode-changed or binary')
        elif raw.startswith(('index ', '--- ', '+++ ')) or raw == '':
            continue
        elif raw.startswith('@@'):
            if not flush(): return bad(where)
        elif raw.startswith('\\'):
            if last: noeol[last] = True   # "\ No newline at end of file" belongs to the line just above
        elif raw.startswith('-'):
            minus.append(raw[1:]); last = '-'
        elif raw.startswith('+'):
            plus.append(raw[1:]); last = '+'
    if not flush(): return bad(where)
    print('OK %d' % n)


def bad(where, why='a changed line is not its old self minus the marker'):
    print('BAD %s in %s' % (why, where))


main()
