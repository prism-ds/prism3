## (2026-12-09) — Studio as the hub for brand startup, Figma, the repo and ejected code: a vision draft

**What changed.** A new design doc, `docs/49-studio-app-and-repo-sync.md`, records an idea the owner raised on
2026-12-09: Studio as a Mac app that still manages Figma, and also connects to a GitHub repo, opens pull requests for
brand changes, and tracks ejected code so engine updates arrive as reviewable diffs. The owner added a fourth pillar the
same day, brand startup: a section of Studio that starts a brand from Figma files, web pages, guideline and
tone-of-voice PDFs, repos, or no brand at all, and ends every source in one review screen. It is a proposal for the owner.
Nothing is decided or built, and no engine, Studio or plugin code changes.

**What the reading found.**
- **Figma's variables REST API is Enterprise-only for reads too.** Figma's Variables REST API page sets the plan to
  Enterprise for both `GET` and `POST`. The idea as first framed assumed reads were open to every plan. So the Figma
  leg stays plugin-first, and the default design needs no Figma token.
- **Web sign-in to GitHub needs a server.** GitHub's web flow needs the client secret at the token exchange, and its
  docs say CORS pre-flight requests are not supported. Web Studio is a static site and the plugin iframe has no
  server, so either one needs a small token-exchange function. A Mac app can use GitHub's device flow instead.
- **Adding GitHub to the plugin moves a promise.** "Prism3 Studio"'s manifest tells designers it makes no other
  network calls. Raised as Q-SA2.
- **Ejection tracking reverses `docs/19` §2's "cut the cord".** Raised as Q-SA7. Generated component code is decided
  (`docs/35` §9.1) but not built, so tracking can start with the token CSS (#3408 S1).
- **Brand startup builds on more than it adds, for Figma files.** The facts scan (#3685, #4633), the resumable
  bridge capture (#4700, #4718) and the seed (#3936) exist, and the owner answered the inference spike's Q1–Q10
  on #2853. Two things hold it back. The external corpus rows are unscored, and #2853 Q7 A puts any screen after
  that score. And the plugin's `scan-facts` command ships in the dev build only. Raised as Q-SA9 to Q-SA13.

**Held by.** The owner's answers to Q-SA1 to Q-SA13. Docs only.
