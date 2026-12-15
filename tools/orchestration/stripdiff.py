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

A prefix marker counts only right after a comment opener. A marker that starts inside a string literal
(code: '...', "...", `...`) or a code span (markdown: `...`) is content, not a comment, so removing it
is BAD. The check reads one line at a time, so a string that opened on an earlier line is not seen.
Trailing whitespace may differ only on a line that lost a marker.
"""
import re, sys

TRAIL = re.compile(r' ?// DRAFT \(#\d+\) *$')
PREFIX = re.compile(r'(//|/\*\*?|\*|#|<!--)(\s*)DRAFT \(#\d+\): ?')
HTML = re.compile(r' ?<!-- DRAFT \(#\d+\) -->')
ONLY = re.compile(r'^\s*(//|/\*\*?|\*|#|<!--)?\s*DRAFT \(#\d+\):?\s*(\*/|-->)?\s*$')
HEADER_BAD = re.compile(r'^(new file mode|deleted file mode|old mode|new mode|rename |copy |similarity |Binary files|GIT binary patch)')


def in_string(line, end, md):
    """True when position `end` of `line` falls inside a string literal (code) or a code span (markdown)."""
    quotes = '`' if md else '"\'`'
    q, i = None, 0
    while i < end:
        c = line[i]
        if q:
            if c == '\\' and not md:
                i += 2
                continue
            if c == q:
                q = None
        elif not md and line.startswith(('//', '/*'), i):
            return False          # a comment opened before the marker: nothing after it is a string
        elif c in quotes:
            q = c
        i += 1
    return q is not None


def sub_outside_strings(rx, repl, line, md):
    return rx.sub(lambda m: m.group(0) if in_string(line, m.start(), md) else m.expand(repl), line)


def strip(line, md=False):
    line = sub_outside_strings(TRAIL, '', line, md)
    line = sub_outside_strings(HTML, '', line, md)
    return sub_outside_strings(PREFIX, r'\1\2', line, md)


def main():
    minus, plus, where, n = [], [], '?', 0
    noeol, last = {'-': False, '+': False}, None
    in_header = False   # between a file's `diff --git` and its first `@@`: only there is `--- `/`+++ ` a header

    def flush():
        nonlocal minus, plus, n, noeol, last
        md = where.endswith(('.md', '.mdx'))
        want = []   # (the line with its marker removed, whether it had one)
        for m in minus:
            s = strip(m, md)
            if s != m and ONLY.match(m):
                n += 1
                continue
            if s != m:
                n += 1
            want.append((s, s != m))
        got = plus
        ok = len(want) == len(got) and all(w == g or (marked and w.rstrip() == g) for (w, marked), g in zip(want, got))
        ok = ok and noeol['-'] == noeol['+']
        minus, plus, noeol, last = [], [], {'-': False, '+': False}, None
        return ok

    for raw in sys.stdin.read().split('\n'):
        if raw.startswith('diff --git'):
            if not flush(): return bad(where)
            where = raw.split(' b/', 1)[-1]
            in_header = True
        elif in_header and HEADER_BAD.match(raw):
            return bad(where, 'file added, deleted, renamed, mode-changed or binary')
        elif in_header and (raw.startswith(('index ', '--- ', '+++ ')) or raw == ''):
            continue
        elif raw == '':
            continue
        elif raw.startswith('@@'):
            in_header = False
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
