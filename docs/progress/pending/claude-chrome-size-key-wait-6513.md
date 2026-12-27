## (2026-12-26) — The grip's message counts wait for the last message (#6513)

**What changed.** In `test-chrome.mjs` section `6333`, every count of the grip's size messages now waits for the last of them: a mark posted after them, then the number the arm expects, at most 3 s. Each arrow key is read with the key still down, then once it is up.

**What a diff cannot show.** The key-down message already sets the window size the check waited for, so the key-up message could still be on its way. Holding that one message back 150ms gave CI's reading on both screens, seven of eight. The old check also passed a size kept as the key went down, because `press` sends the same list either way; only the down-then-up read tells them apart. The presses, the held Enter and the drag counted the same way and wait too.
