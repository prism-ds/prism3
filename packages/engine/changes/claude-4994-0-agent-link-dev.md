---
engine: patch
---
Plugin: a development build remembers the Agent link switch between launches (#4994). If you leave the link on and close Prism3, it turns the link off, and the next launch of the same development build turns it back on, answering any command already waiting in the file as stale rather than running it, and shows a one-line notice that it did. A switch made while that launch is still reading wins. Release builds ("Prism3 Studio" and "Prism3 Studio Offline") carry none of this: the link is off at every launch and nothing is kept. No committed artifact moves.
