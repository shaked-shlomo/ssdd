# Antigravity adapter

Wires the same `.ssdd/hooks/` scripts into Antigravity's hook system.
Antigravity loads `AGENTS.md` and `.agents/skills/` without help, and the git
pre-commit gate runs under any harness, so the adapter is only hooks.

## Wiring (after `bin/ssdd.mjs install <repo>`, or `--adapters …,antigravity`)

1. `.agents/hooks.json`: managed from [hooks.json](hooks.json), and `update`
   merges it. It has three named hooks:
   - `ssdd-work-state` on `SessionStart` (the work-state view, injected as a
     system message)
   - `ssdd-git-guard` and `ssdd-prod-guard` on `PreToolUse` `run_command`

   Antigravity merges named hooks from every `hooks.json` it finds, so a
   project hook beside these goes under its own name.
2. Fill `AGENTS.md`, or merge `AGENTS.ssdd.md` into it. `install` already set
   `core.hooksPath`, or printed the command if it couldn't.
3. Start a new conversation, so Antigravity loads the hooks.

## Gotchas

- **The hook's cwd is `.agents/`**, the folder holding `hooks.json`, so
  commands are `node ../.ssdd/hooks/…`. That's the opposite of Cursor's rule.
  The scripts find the repo with `git rev-parse` from there, so a linked
  worktree uses its own copy.
- **Workspace hooks fail open.** A non-zero exit, a timeout, or output that
  isn't the exact JSON shape is logged and the call runs. So under
  Antigravity the guards always exit 0:
  - a block prints `{"decision":"deny","reason":…}`
  - prod-guard's ask prints `force_ask`, which asks even when the user chose
    "Always allow" for that command
  - an allow prints nothing. `"allow"` would approve the call past the
    user's own permission settings.

  The output is parsed strictly (protojson), so a key Antigravity doesn't
  know voids `SessionStart` output.
- **Payloads are camelCase.** The command is in `toolCall.args.CommandLine`
  and an edited file in `toolCall.args.Path`, beside `hookEventName`, `cwd`
  and `workspacePaths`. `stdin-payload.mjs` reads them.

## Not wired, and why

- **git-guard's warnings** (bulk add, amend). An allowed call has no channel
  back to the agent, so they aren't shown. The commit still meets the gate.
- **convention-lint on edit.** `PostToolUse` can only replace a tool's
  result, not add a note beside it. The lint runs at commit.
- **prod-guard on MCP calls.** Antigravity's MCP tool names weren't seen in a
  transcript yet. A Supabase write through an MCP server isn't asked about
  here; the same write from the shell is. Add a matcher once a real payload
  shows the name and arguments.
- **Reviewer subagents.** Antigravity's agent files need their own
  frontmatter (`subagent: true`, its tool names), so `.ssdd/reviewers/` can't
  be linked as they are for Claude Code. `AGENTS.md` covers this case: a
  subagent briefed with the reviewer file, or the file as a checklist.

Checked against Antigravity 2.39.0's bundled `agy-customizations` docs and
the owner's transcripts, 2026-12-11.
