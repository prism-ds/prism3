# Working with AI

An AI agent can use Prism3 in a code project, in an open Figma file, or from the command line. Pick the row that matches the work; each section below says how to set it up.

| The work | What the agent needs |
|---|---|
| Build an interface with a brand's tokens and components | [The skills](#give-the-agent-the-skills) and [the MCP server](#connect-the-mcp-server) |
| Author a brand from a brief | [The skills](#give-the-agent-the-skills) and [the MCP server](#connect-the-mcp-server) |
| Work in a Figma file | [The agent link](agent-link.md), which you turn on in the plugin |
| Learn about Prism3 without installing anything | [The text files](#point-it-at-the-text-files) |
| Check what an agent built | [The score](#check-what-it-built) |

## Give the agent the skills

A skill is a set of instructions for one kind of task. Run this in the project the agent works in:

```bash
npx skills@1.12.1 add https://prism3-ds.vercel.app
```

In a terminal it asks which skills to install, and for which agent; when an agent runs it, it installs every skill. For one, add `--skill` and its name, such as `--skill prism3-build-ui`. Running it again replaces the installed skill files, so an edit made to one is lost. <!-- src: README.md@"Run in a terminal, it asks which skills".."add https://prism3-ds.vercel.app --skill" -->

| Skill | What it teaches |
|---|---|
| `prism3-theme` | Author a brand from a brief. |
| `prism3-build-ui` | Build an interface from a brand's tokens. |
| `prism3-build-screens` | Build whole screens from a brief, in code or in Figma. |
| `prism3-motion` | Animate with the brand's motion tokens, reduced motion included. |
| `prism3-rebind` | Move an existing Figma file onto Prism3. |
| `prism3-bridge` | Work in a Figma file through the desktop bridge. |
| `prism3-build-component` | Author a new component definition, for work on Prism3 itself. |

## Connect the MCP server

MCP (Model Context Protocol) is the standard way an AI agent connects to a tool. Prism3's server lets an agent look up a component's props and a token's value for your brand, generate a brand and check its contrast. It needs Node 20 or later and a clone of the repository. <!-- src: packages/engine/README.md@"`2026-07-28` and `2024-11-05`, and has no dependencies."#d44a5100 -->

For Claude Code, run this in the project the agent works in, with the path to your clone:

```bash
claude mcp add prism3 -- npx --yes tsx@4 /path/to/prism3/packages/engine/mcp.ts
```

Another client takes the same command. The server also gives the skills to a client that can read them, so an agent connected to it needs no separate install. It doesn't write to Figma, and it has no web address, so a client that can only reach a URL can't use it. <!-- src: packages/engine/README.md@"- It doesn't write to"#782d7cd2 --> [Commands](https://prism3-ds.vercel.app/docs/reference/commands.html) lists each tool and what it does.

## Point it at the text files

Any agent that can open a web address can read these, with nothing installed:

- [llms.txt](../llms.txt): where to start, and what to call.
- [llms-full.txt](https://prism3-ds.vercel.app/llms-full.txt): every guide in one file.
- [commands.json](../reference/commands.json): each tool, agent-link command and command-line entry point, with its arguments.
- [figma-conventions.json](../reference/figma-conventions.json): how a Prism3 Figma file is laid out and named. [Figma conventions](https://prism3-ds.vercel.app/docs/reference/figma-conventions.html) is the same, as a page.

## Check what it built

`score_consumption`, on the MCP server, takes the tokens an agent used and the color pairs it put together. It reports: <!-- src: packages/engine/mcp.ts@"name: 'score_consumption'".."contrast-contract compliance for every pair" -->

- **Invented tokens:** names the brand doesn't have.
- **Primitives reached past a role:** a palette step used where a role, such as `color.text.primary`, belongs.
- **Contrast:** whether each pair clears its floor in every mode.

It checks the names and pairs it is given. It doesn't look at the screen, so look at that yourself. The command line can score a folder of code; [Commands](https://prism3-ds.vercel.app/docs/reference/commands.html#cli) has the line. The [agent eval](../reports/agent-adherence.md) shows how one recorded run scored, with the build-ui skill and without it, failures included.
