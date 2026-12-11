# Changelog

Versions follow semver, adapted to a framework that lives inside other repos:

- **MAJOR**: needs manual steps in an injected repo, such as a layout move, a
  stamp-file or config contract change, or a renamed hook.
- **MINOR**: new reviewers, skills, or features that update cleanly.
- **PATCH**: fixes and wording.

`bin/ssdd.mjs update` prints every entry between a repo's locked version and
the target, so upgrade steps belong here and not only in commit messages.

## [3.10.0] — 2026-12-11

An Antigravity adapter, and every adapter by default.

### Added
- **`antigravity` adapter.** It manages `.agents/hooks.json`: the work-state
  view at session start, and git-guard and prod-guard before each
  `run_command`. Antigravity already loads `AGENTS.md` and `.agents/skills/`,
  and the git pre-commit is the gate there too.
  - Under Antigravity the guards exit 0 and answer
    `{"decision":"deny"|"force_ask","reason"}`, since a workspace hook fails
    open on any non-zero exit. An allow prints nothing.
  - Not wired, and why: [adapters/antigravity/README.md](adapters/antigravity/README.md#not-wired-and-why)
    (git-guard's warnings, the lint at edit time, prod-guard on MCP calls,
    reviewer subagents).
- `status` names a harness adapter the lock lacks, with the `update …
  --adapters …` command that adds it.

### Changed
- **`install` defaults to every harness adapter**
  (`claude-code,cursor,antigravity`), not `generic`. Each adapter's files sit
  unused under the other harnesses.
  - A harness whose hook file (`.cursor/hooks.json`, `.agents/hooks.json`)
    is already the project's own is left out and named, not overwritten.
  - `adopt` defaults to the harnesses whose wiring the repo already has.
  - `update` keeps the lock's list, and `generic` still means no harness
    wiring.
- The shared layer no longer reads as Claude-only: `AGENTS.md`'s reviewer
  line, `/new-reviewer` step 3 and `/cleanup`'s harness review name what to
  do in each harness. `gate-reviewer` covers `.agents/hooks.json`.

### Upgrade
- To add Antigravity's hooks to an installed repo, run
  `update <repo> --adapters claude-code,cursor,antigravity` (list what the
  repo already has, plus `antigravity`), then commit `.agents/hooks.json`.
- A repo routing `gate-reviewer`: add `"^\\.agents/hooks\\.json$"` to its
  paths (snippet in `reviewers/gate-reviewer.md`).

## [3.9.4] — 2026-12-02

### Fixed
- `/migrate`: a checklist item copied into a new criterion drops only its
  head (list marker, checkbox, a leading ⬜/✅); its text keeps its bold, code
  and links as written. "Word for word" alone let Hatedate's migration strip
  inline bold.

## [3.9.3] — 2026-12-02

The two deferred findings, before prizma's migration.

### Fixed
- **Installed selftests pass.** Four selftests read
  `mechanisms/config.example.json`, which an install doesn't ship, so
  `node --test .ssdd/hooks/*.selftest.mjs .ssdd/packs/*/*.selftest.mjs` in an
  injected repo failed 4 tests at 3.9.2. They now skip there (still run in
  SSDD's own tree), and a repo test catches a new one that doesn't.
- **`install` and `update` don't seed through a dangling symlink.** A
  symlink to a missing file at a seeded path (`BACKLOG.md`,
  `.ssdd/config.json`, …) made the seed write wherever it pointed. It's now
  named (`not seeded <path>: it's a symlink to a missing file`) and left
  alone.

## [3.9.2] — 2026-11-17

### Changed
- `/skills-audit` writes a load rule for every skill it adopts: one line in
  the project's `AGENTS.md` under `## Skills`, `- Before <the work it
  covers>, load <name>.` It used to route skills only when `AGENTS.md`
  already had a routing section, which the template doesn't, so an adopted
  skill loaded only when its description happened to match. Hatedate's
  "MUST-USE before any RN code" line for `react-native-best-practices` is
  the shape.

### Upgrade (optional)
- A repo that already ran `/skills-audit`: add the `## Skills` lines for
  what `.ssdd/skills.json` lists as adopted.

## [3.9.1] — 2026-11-13

### Docs
- README: packs can add a reviewer and checks, not only a guard; the optional
  parts (`--with drift-audit`, `--with dependency-versioning`); `adopt` before
  `update` for a repo that copied SSDD in before lock files; `/doctor
  prompt-audit` is Claude Code's.

## [3.9.0] — 2026-11-13

The Supabase pack reviews `supabase/` and checks the migration history before
a merge.

### Added
- **A pack can ship reviewers.** `packs/<name>/reviewers/*.md` install into
  `.ssdd/reviewers/` beside the framework's (the claude-code adapter links
  them into `.claude/agents/`), and leave with the pack. A name that clashes
  with a framework reviewer is refused. A pack's `routes.json` holds its
  suggested routes: `install`, `update` and `status` print one while no route
  in `.ssdd/config.json` names its reviewer, and never write the config.
- **`supabase-security-reviewer`**, from Hatedate's reviewer, kept to the
  invariants that hold in any Supabase project: RLS with `WITH CHECK` in the
  creating migration, grants in the same migration (a new function is
  EXECUTE-able by PUBLIC), `SECURITY DEFINER` with a pinned `search_path`,
  trigger functions with EXECUTE revoked, the caller's identity from the
  token, realtime filters that aren't a boundary, applied migrations never
  edited, proofs that assert as `authenticated`. With no advisor output in its
  prompt it reports `⚠️ ADVISOR NOT RUN`. Project facts (the ref, privileged
  fields, the service-role holders, the advisor baseline) go in its Project
  section.
- **`sync-check.mjs`**, from Hatedate's `/migration` skill: before a merge, it
  fails on what the GitHub integration's deploy-on-merge can't catch: an
  out-of-order version, an edited applied migration, a version applied early
  without an `applied-early:` line in the PR, a version applied with no file.
  Versions may be 14-digit timestamps or a `0001_` sequence: the width is the
  oldest applied version's, or `--digits`.

### Upgrade (optional)
- A Supabase repo: run `update` (the lock keeps the pack), fill the Project
  section of `.ssdd/reviewers/supabase-security-reviewer.md`, and add the
  printed route to `.ssdd/config.json`, and `^supabase/functions/` to
  `security-reviewer`'s paths (it owns an edge function's inbound gates).
- A repo with its own `.claude/agents/supabase-security-reviewer.md` (a file,
  not a link): `update` warns instead of linking. Move its project facts into
  the Project section, delete the file, and run `update` again. A repo with
  its own migration check can switch to `sync-check.mjs`.

## [3.8.1] — 2026-11-13

Lessons prizma and Hatedate learned in their own copies of SSDD's rules,
ported as one line each.

### Changed
- **Reviewers.**
  - docs-sync: a doc, map or rule the diff adds gets a Documentation Map
    row.
  - convention: a dumping-ground file the diff grows is ⚠️ at any size.
  - performance: a claim about live database state is `⚠️ verify live`;
    tuning outside the default classes cites a measurement.
  - resilience and `SDD.md` §4: every new behavior's test fails without
    the change (prizma's convention reviewer caught green-on-deletion tests);
    check 8 asks a rule change that produced stored data for its recompute
    path.
  - security: an empty or short shared secret is misconfigured, never
    authorized; a comparison secret is never a database or admin key; a
    public env prefix puts the value in the client bundle; rate limiting is a
    security control.
- `/cleanup`: a dead file is deleted only on a grep for its basename, quoted
  or not, rerun right before the deletion.
- The drift audit checks decision records (a changed decision needs a
  supersession note) and runs generated docs' checks; a snapshot doc gets ⚠️
  at most.
- The AGENTS template: never invent a name, path or value; ask before an
  edit outside the task's scope.
- `config.example.json`: `git push --force-with-lease`, `git -C <dir>` and
  `-c` forms included, asks in Claude Code and is refused in Cursor, which
  can't ask (`productionGuard.extraRules`). It used to pass silently while the
  example's force-push rule said "only after the user's explicit go-ahead".

### Upgrade (optional)
- `AGENTS.md` and `.ssdd/config.json` are project-owned: `update` prints the
  template's changes. Copy the two template lines and the force-with-lease
  rule in if you want them.

## [3.8.0] — 2026-11-13

Review rounds cost less, and npm repos can opt into a dependency-versioning
skill.

### Added
- **`/dependency-versioning`**, an optional part (`--with
  dependency-versioning`), from the skill prizma and Hatedate each carry.
  Install the newest version published at least 7 days ago and inside the
  project's compatibility range; the one exception is a younger version that
  fixes a known, disclosed advisory. `age-scan.mjs` checks every changed
  version in `package-lock.json`, transitive and nested ones included, and
  `peer-check.mjs` the required peers of every top-level installed package. The project section
  holds the compatibility range, the checks and where versions are recorded.

### Changed
- `SDD.md` §4 and the gate's block message: each review dispatch is a new
  agent given its delta and open findings, not one resumed from an earlier
  round, which re-reads its whole history. A round's findings are all fixed
  or triaged before the next round: one re-review per round of fixes, not
  per fix. Measured on prizma PR 130: rounds 2–5 were 5.5M of the session's
  10.5M input-token equivalents, because each round resumed all six
  reviewers after their cache had expired.

### Upgrade (optional)
- An npm repo with its own dependency skill: run `update --with <the lock's
  parts>,dependency-versioning` (`--with` sets the whole list, so name
  `drift-audit` too if you have it). Then move the old skill's compatibility
  table and checks into the new project section and delete the old copy.
  - The old copy is in `.agents/skills/dependency-versioning/`: `update`
    writes `SKILL.md.ssdd-new` beside it, and the `.mjs` scripts beside the
    old `.js` ones. Merge, then delete the `.ssdd-new` file and the `.js` ones.
  - The old copy is a real folder in `.claude/skills/dependency-versioning/`:
    `update` warns instead of linking it. Move what's project-specific, delete
    the folder, and run `update` again.

## [3.7.0] — 2026-11-08

One onboarding command: `/migrate` replaces `/migrate-plans` and
`/migrate-backlog`.

### Changed
- **`/migrate`**, run once by name, does both halves in order on one branch:
  plans to v3's format, then the backlog to `BACKLOG.md`, each its own commit
  and each skipped when there's nothing to do. Plans go first: the backlog half
  rewrites mentions inside plans, and the pre-commit refuses a staged plan
  with a Status outside the six or a closed one missing entries. Each
  half's steps are the old skill's; the lock floor is 3.7.0.
- The session view, `install` and `update` point to `/migrate`.

### Removed
- `/migrate-plans` and `/migrate-backlog`. `update` removes them where they're
  as installed; a copy the project edited stays beside `/migrate`.

### Upgrade
- Where an earlier version's step says `/migrate-plans` or `/migrate-backlog`,
  run `/migrate` once instead.

## [3.6.0] — 2026-11-04

v3.6, one backlog: every SSDD repo keeps its remaining work, deferred review
findings included, in one `BACKLOG.md` at its root. A repo that keeps it under
another name moves it once. See `SPEC.md` → v3.6.

### Added
- **`BACKLOG.md`.** `install` and `update` seed it from
  `process/templates/backlog-template.md`: Now, Next, Later, Deferred review
  findings, Done. A deferred finding gets one row with its `F<n>` ID. It's a
  process rule; the gate doesn't check it.
- **The candidate line.** A repo with a `.md` at the root or in `docs/` named
  like a backlog (`backlog`, `todo`, `roadmap`, `requirements…`,
  `…requirements`, `…checklist`) and no `BACKLOG.md` gets none. `install` and
  `update` print `not seeded BACKLOG.md: <path> looks like this repo's backlog
  — run /migrate-backlog`.
- **`/migrate-backlog`**, run once by name. A report first: the rename, each
  section nested under the template's with its heading kept, rows moved with
  their words, the mentions it rewrites by group, short names to approve one
  by one. Then the move, a check that every old line survives, and one commit
  on a branch. Done history stays, and managed files as installed are skipped.

### Changed
- `SDD.md` §3 and §7, the ledger template, `/new-reviewer`, the docs-sync
  reviewer and the AGENTS template's Documentation Map name `BACKLOG.md`
  where they named a requirements checklist four ways. docs-sync checks that
  a deferred finding has its row, and no longer asks for a dated changelog
  bullet.
- The security reviewer: a deferred finding's row never carries the exploit
  path, since on a public repo it's public. Its threat-model citation moved
  to SSDD's `docs/limitations.md`.
- SSDD's own backlog moved to `BACKLOG.md` at the root.

### Upgrade (optional)
- `AGENTS.md` is project-owned: `update` prints the template's change. Add
  the `BACKLOG.md` row to your Documentation Map.
- If `update` printed `not seeded BACKLOG.md`, run `/migrate-backlog` on a
  branch. It needs this version's lock, so update first, and `/migrate-plans`
  before it: the commit rewrites plans, and the pre-commit checks them.

## [3.5.0] — 2026-11-02

v3.5, findings have outcomes: the gate loop converges. A re-review is told
which findings are still open and answers each by ID; a finding the change
didn't introduce doesn't stay open; a loop that keeps going is told to stop
and ask. Nothing new blocks a commit, and it runs the same on every harness.
No upgrade steps: the stamp file stays version 2 (new fields only, which
older gates keep), `maxRounds` is optional, and the reviewers update as
managed files. See `SPEC.md` → v3.5.

### Added
- **`--stamp <reviewer> --report <file|->`** reads the reviewer's reply and
  records its findings in the stamp file, each with an ID (`F<n>`) that
  `--stamp` prints. A reply with no verdict line, or `NO DIFF`, is refused
  and nothing is stamped. `--report` is optional: without it a stamp
  records no findings and says so. A count of `❌` lines that doesn't match
  the verdict's N stamps anyway, with a note.
- **The re-review list.** The block message hands each owing reviewer its
  open findings by ID, place and text (and its `⚠️` as already noted). A
  reply's `✅ [F<n>] fixed` closes one; `❌ [F<n>]` keeps it open; a finding
  reported again under a new line keeps its ID.
- **`[pre-existing]`.** A finding that holds against HEAD's code too is
  `❌ [pre-existing] …`; it isn't listed as open and doesn't make a round,
  unless it cites a line the change adds or a new file.
- **`reviewGate.maxRounds`** (default 3): when a reviewer has re-reviewed a
  file that many times with a finding still open, the block message says
  not to dispatch another round, but to ask the user. A warning, like
  `maxRoutedFiles`.
- `review-report.mjs` (the parse) and `added-lines.mjs` (moved out of
  `convention-lint.mjs`), with their selftests and `review-findings.selftest.mjs`.

### Changed
- The block message prints one stamp line per owing reviewer, each with
  `--report <its reply>`.
- The triage note names each open `❌` by ID, reviewer and place, instead
  of copying a review's count onto every file it covered.
- A stamp whose reviewer has an open `❌` on a file doesn't carry over a
  comment-only change to it: that reviewer re-reviews the file.
- Every framework reviewer and the domain template gain one report step:
  one finding per line with its `path:line`, `[pre-existing]`, answers by
  ID, and N counts the `❌` lines. gate-reviewer's check 5 covers the
  finding line.
- `SDD.md` §3/§4 and the ledger template use the outcome words (`fixed`,
  `wrong`, `intentional`, `minor`, `deferred`, `pre-existing`) and the
  `--report` step.

## [3.4.0] — 2026-11-01

v3.4, the gate lives in git: the review gate is the pre-commit, which every
harness and every human meets at `git commit`. The harness hooks keep only
what holds the pre-commit in the loop, what guards an action that goes out,
and two conveniences (the session view, edit-time lint); none adds a rule of
its own. See `SPEC.md` → v3.4.

### Removed
- **The harness review gate**: `review-gate.mjs` on Claude Code's
  PreToolUse(Bash) and Cursor's `beforeShellExecution`, with the shape checks
  it needed because it ran before the command (the repo walk, the refusal of
  `git add … && git commit`, `commit -a/-i/-o` and `commit <path>`, the `if`
  filter) and `commandStart`, `gitInvocation` and `isCommit` in `git-cmd.mjs`.
  git runs the pre-commit on the index it commits, in the repo it commits
  to, so a chained add, a `cd` or `-a` is judged right without them.
- **Completion stamps**: the `SubagentStart` / `SubagentStop` entries, the
  transcript reader, the verdict parser, the model allow-list and
  `model-id.mjs`. They were Claude-only and opt-in, no project turned them
  on, and a reviewer dispatched before `git add` stamped nothing, silently.
- git-guard's PreToolUse(Edit|Write) entry and its check of
  `.git/ssdd-review-*` paths, and its rules for the `GIT_CONFIG_PARAMETERS`
  / `GIT_CONFIG_KEY_<n>` env forms, abbreviated write options
  (`--unset-a`) and shell expansion before the key. No agent was seen using
  any of them; each comes back with the incident that shows one.
- Four Claude Code hook entries (9 → 5) and one Cursor entry (6 → 5).
- Nine config keys no project set: `reviewGate.stamping`,
  `reviewGate.reviewerModels`, `reviewGate.exclude`,
  `preCommit.blockUntracked`, `gitGuard.blockBulkAdd`,
  `gitGuard.blockNoVerify`, `gitGuard.blockAmend`,
  `gitGuard.blockHooksPath` and `modelReview.generation`, with the session
  view's new-model line (the checklist stays in `docs/usage.md`). A config
  that still holds one keeps working: the key is ignored, and `status` and
  `update` name it.

### Changed
- **One gate, in git.** `.githooks/pre-commit` runs `review-gate.mjs
  --pre-commit`, the same on every harness. Its block message names `--repo
  <its repo>` in the stamp command, since it can't know the agent's cwd.
  `SSDD_REVIEW_SKIP=1 git commit …` still works. A stale harness entry
  that still calls `review-gate.mjs` with no mode exits 0 and prints
  nothing (`{"permission":"allow"}` for Cursor).
- **`--stamp` before `git add`.** A stamp keys each routed file's work-tree
  content as `git add` would (through a scratch copy of the index), so a
  review run before staging counts: stage, stamp and commit in any order, or
  in one call. A file whose staged copy differs from the work tree stays
  owed until it's added, and `--stamp` says so. Every reviewer reads `git
  diff HEAD` for its routed files. `--stamp` keys the repo git finds from
  the cwd (or `--repo`), not `SSDD_PROJECT_DIR` / `CLAUDE_PROJECT_DIR`.
- **A comment-only change carries a clean stamp.** When a staged JS/TS-family
  file differs from a reviewer's stamped blob only in blank lines, whole-line
  `//` comments and trailing whitespace, that stamp still meets the gate, if
  HEAD's side and both modes are unchanged, the file is a regular file, and
  the stamp records no issues. The comment
  reviewer, `reviewGate.commentReviewer` (new; default
  `docs-sync-reviewer`), still owes the file and gets the `git diff <old>
  <new>` delta; when it isn't routed to the file, nothing carries.
  docs-sync's contract gains a section: check each changed comment's claim
  against the code. The check (`comment-only.mjs`) is line-based and errs
  toward review: a trailing comment, a block or JSDoc comment, a comment a
  tool reads (`eslint`, `@ts-`, `ignore`, …), a line a template, JSX element,
  block comment or `\` continuation may hold, and a line that moves a
  next-line directive's target are all reviewed. The carry is computed per
  judgment and never written; the stamp keeps its old key.
- **A global `reviewGate.exclude` is no longer read.** Files it excluded
  (test files, in 3.3.2's example config) are routed to their reviewers
  again until the patterns move into each route's `exclude`, as the example
  config now does.
- git-guard blocks only what keeps the pre-commit running: `commit -n` /
  `--no-verify` and writes to `core.hooksPath`, plus `extraRules` (the
  example's force push). `git add -A` / `.` / `--all` and `commit --amend`
  run with a warning that says what to do instead: `additionalContext`
  under Claude Code, `agent_message` on Cursor's allow, best effort.
- Convention lint warns at commit too: `--staged` prints its findings and
  exits 0. A file-list run (CI) still exits 1 on a finding, and a config it
  can't read still fails the commit.
- **Armed means the gate runs.** The pre-commit git resolves must run
  `review-gate.mjs … --pre-commit` on a line that isn't a comment;
  otherwise `status`, `update` and the session view call it dormant and
  give the fix. A wrapper that calls `.githooks/pre-commit` reads as
  dormant: a false warning, never a block.
- **`status` and `update` report wiring.** For Claude Code's seeded
  `.claude/settings.json` they list the template's hook entries the project
  lacks, with what each runs, and the entries the template dropped as safe
  to remove. Nothing rewrites a project-owned file.
- `SDD.md` §4, the AGENTS template ("commit in a separate call" goes) and
  the CLAUDE.md template (now `@AGENTS.md` alone) match;
  `docs/limitations.md` records what the pre-commit can't see.

### Upgrade (optional)
- Remove the `.claude/settings.json` entries `update` lists as safe to
  remove (`status` lists them too, once the lock is on 3.4.0). Until you do
  they're harmless: the old review-gate entries exit 0 and git-guard on an
  edit allows.
- Delete the config keys `status` names as obsolete.
- Move a `reviewGate.exclude` into each route's `exclude`. This replaces
  3.3.2's upgrade step, which added `reviewGate.exclude` for tests.
- `AGENTS.md` and `CLAUDE.md` are project-owned: `update` prints how their
  templates changed. Drop "commit in a separate call" and CLAUDE.md's
  completion-stamp paragraph.

## [3.3.2] — 2026-10-30

From the 2026-10-23 audit: the process cost more than it caught in places.
Hard blocks stay where a mistake is irreversible or outward-facing; what an
agent can undo warns or goes.

### Changed
- `pre-commit` runs every step and refuses the commit if any failed. With
  `set -e` a lint finding hid what the review gate owed until the next try.
- The edit-time convention lint reports only the lines that edit added,
  and under Claude Code as a warning (exit 0, `additionalContext`) rather
  than a tool error. Cursor keeps exit 2; the pre-commit still blocks. A
  line holding `ssdd-lint-ignore` is skipped by every rule.
- git-guard and the review gate print nothing on an allowed Bash call
  under Claude Code. The dormant-hook note moves from every commit to the
  session-start view, which also folds two or more "IN PROGRESS on main"
  plans into one line.
- `gitGuard.blockAmend` defaults to false, in the example and the loader:
  an amend is local, and force-push is still blocked.
- The example config routes fewer reviewers per file (a service gets
  three, a util one), excludes test files from every route, and its
  hex-colour rule no longer matches comments or `#1234`.
- `/migrate-plans`, `/skills-audit` and `/new-reviewer` set
  `disable-model-invocation`: you run them by name, and their descriptions
  leave every session's context.
- `SDD.md`: the second-agent check runs on ledger rows that claim a fix and
  in the final review's fix pass, not on every row; the clarify pass is
  optional for a single-task plan; a ledger is one line per task and per
  deferred Minor. The ledger template and the AGENTS template match.
- Reviewers: one owner per concern (tests and timeouts → resilience, the
  key inventory → docs-sync); `effort: medium` for performance and
  resilience; shorter boundary and report text, verdict words unchanged.
  Security treats an evasion shape in the gate's own scripts that no agent
  was seen using as a warning at most.
- `usage.md` and `limitations.md` link instead of restating;
  `model-era-review.md` is marked history.

### Upgrade (optional)
- `.ssdd/config.json` is project-owned, and a seeded one says
  `"blockAmend": true`, so it keeps blocking amends. To take the new
  defaults, set it to false, add `reviewGate.exclude` for tests, and
  narrow your routes.
- `AGENTS.md` is project-owned: `update` prints its template's change; port
  the amend and clarify-pass lines.

## [3.3.1] — 2026-10-22

The minors v3 Part 5's final review deferred.

### Fixed
- `CLAUDE.md` and `SDD.md` §4 said a reviewer subagent's completion stamp
  covers the files it was dispatched on. The hook stamps every staged file
  routed to that reviewer, as staged when it started, whatever its prompt
  named, so a reviewer handed only some of the files it owes stamps the
  rest unread. Both now say so: name every file it owes.
- `update --with none` with the drift audit's domain list filled in kept the
  edited `SKILL.md` ("removed upstream") but deleted the runbook it points
  at, and turning the part back on then wrote a `.ssdd-new` beside it and
  exited 1. A part turned off now goes whole: if any of its files is edited,
  all of them stay, still in the lock, reported as "deselected (--with)",
  and `update --with drift-audit` merges into them as usual. `git rm` your
  edited files and the next `update` removes the rest. `update` now refuses
  a lock whose managed paths leave the repo, and never deletes a file whose
  folder resolves outside it through a symlink.

### Upgrade (optional)
- `CLAUDE.md` is project-owned: `update` prints its template's change; port
  the stamping sentence into yours.

## [3.3.0] — 2026-10-22

v3 Part 5, trimming: SSDD is only as big as what it does. It keeps facts,
commands, scripts and gotchas, and cuts text that tells the model how to
reason; see `SPEC.md` → v3 → Part 5.

### Added
- **Optional parts.** `install --with drift-audit` installs the drift-audit
  runbook and `/docs-drift-audit`; without it, neither. The lock records the
  parts in `with`, and `status` prints them. `update` keeps them, and a repo
  installed before 3.3.0 keeps the drift audit it has. `update --with
  a,b|none` adds or removes one: an unedited file is deleted, an edited one
  is kept with a warning. A removal also deletes the folders it empties and
  any `.claude/skills` or `.claude/agents` link of SSDD's shape left
  pointing at nothing.
- **The new-model reminder.** When a session starts on a newer Claude model
  generation than the instructions were last reviewed for, the session view
  adds one line pointing at the new-model checklist. The record is
  `modelReview.generation` in `.ssdd/config.json` (default 5); raise it once
  the checklist is done. Claude Code sends no model after `/clear`, so the
  next fresh session shows it. `work-state.mjs --session-start` now reads the
  hook's payload from stdin.

### Changed
- **`/cleanup` is thin.** It resolves the scope and runs `/code-review`
  (Cursor: its bug-review skill) with the user's target, effort and
  `--comment`. It adds the SSDD reviewers the config routes (and
  `docs-sync-reviewer` for docs or config no route covers), checks their
  findings against the files, and presents one plan. Nothing changes until
  the user approves. Its own effort levels, `--fix` and verifier agents are
  gone: `/code-review` has them.
  - Back from prizma's and Hatedate's copies: a PR's scratch worktree links
    the dependencies and copies no env file, every agent gets the worktree
    path, Cursor's checkout and stash steps are skipped, MCP output comes
    from the main session, a data claim is checked against the data,
    `ReportFindings` gets the merged list when the harness's review didn't
    call it and the outcomes after the fixes, `git status --short` is
    re-checked before a commit that follows agent activity, and no `pkill
    -f`.
- **Less text at session start.** A default Claude Code install loads 4,712
  bytes of SSDD text, down from 6,153:
  - the AGENTS template is 43 lines (from 60), leaving the gate's procedure
    to its block message
  - CLAUDE.md keeps one fact, and every skill and reviewer description is
    one line of at most 300 characters
  - `AGENTS.md` and `CLAUDE.md` are project-owned, so `update` only prints
    how their templates changed; port what you want
- **The D3 pass.** `new-plan` (2,268 → 1,309 bytes) runs `work-state.mjs
  --next-plan` and points at SDD.md for the rest. The handover template
  takes the plan number from the same command. `skills-audit` (6,696 →
  6,153) and SDD.md (12,105 → 10,998) drop text that restated a template, a
  script's output or another section, or said how to reason. The reviewers
  keep their checks.
- **Node 22 is the floor.** CI runs Node 22 and 24. Nothing uses an API
  newer than Node 18's yet, so a repo still on Node 20 keeps running.
- **SSDD's own docs** (not installed): SPEC.md is an index of one spec per
  version in `docs/specs/`, and the README is one page, with the detail in
  `docs/usage.md` and `docs/limitations.md`.

### Fixed
- `convention-compliance-reviewer` applies a file-size limit the way the
  project defines it: the project's exemptions (e.g. test files) and
  allowed exceptions (e.g. a stated reason) hold, and it flags only what
  the project's rule flags.

## [3.2.1] — 2026-10-21

### Fixed
- An `echo` or `printf` piped into a shell asks again: `echo supabase db
  push | sh` passed in 3.2.0, which judged echo and printf as text. They're
  text only by their bare names, and only when every other command in the
  call is a known text reader (`grep`, `tail`, `jq`, `cat` …, with no
  variable set on it; not `sort`, `less` or `more`, which can run a
  program); otherwise
  what they print is judged as a command (`| sh`, `| sudo bash`, `| awk
  '{system($0)}'`). The same holds for `productionGuard.extraRules`. Nothing
  to do by hand.
- A selftest failed on Linux, where the scratch repo lives under `/tmp`: its
  "a directory" case used a directory named `tmp`, whose name then appeared
  twice in its own path, so the guard asked for that reason instead. CI
  failed on `v3.2.0` for that reason alone; the guard asked either way.

## [3.2.0] — 2026-10-21

v3 Part 4, the production guard and the Supabase pack: production changes go
one sanctioned way, anything else that would change production asks a
person first with an accurate reason, and reads don't ask; see `SPEC.md` →
v3 → Part 4.

### Added
- **`prod-guard.mjs`**, a harness hook on every shell command and MCP call.
  It judges each command of a call (nested ones too: `bash -c`, `$(…)`, a
  heredoc fed to a shell), never the call's shape, so `| tail`, `2>&1` and
  `> file` change nothing. An ask says "writes to production outside the
  merge path (<writePath>)" or "can't tell what this does: <why>". Claude
  Code gets `ask` (and nothing on an allow, so the user's own permission
  rules still apply). Cursor gets `deny` instead: its hooks don't enforce
  `ask`, so the owner runs the command in their own terminal.
- **`productionGuard`** in `.ssdd/config.json`: `writePath` (quoted in the
  reasons), `extraRules` (`{match, decision: ask|deny, reason}`, e.g. `vercel
  deploy --prod`), and a pack's options under its name. A bad section is a
  config error, and prod-guard then asks on every call.
- **Packs:** knowledge for one stack in `packs/<name>/`, installed as
  managed files in `.ssdd/packs/<name>/`. `install` detects them and records
  them in the lock's `packs`; `update` keeps the lock's list and never
  detects; `status` names a pack the repo now matches but lacks; `--packs
  a,b|none` overrides both.
- **The Supabase pack** (installed where `supabase/config.toml` or the
  Supabase packages are): the CLI by subcommand, `db query` on production
  by its SQL, Supabase MCP tools (every one but the known reads asks;
  `execute_sql` by its SQL), the HTTP APIs (GET passes), and `psql` to a
  Supabase host (a psql meta-command such as `\gexec` asks). Ported from
  Hatedate's supabase-guard with its handover's
  fixes: reads pass without READ ONLY when the static check vouches for
  them, `--help` and `db push --dry-run` pass, a local `db reset` passes,
  heredoc commit messages and PR bodies aren't commands. Proof frames and
  live extensions come from config; `personalReads` (off by default) makes
  reads of named tables or columns ask.
- **`db-read`**, the read path that never asks: `node
  .ssdd/packs/supabase/db-read.mjs "<sql>"` wraps the SQL in `BEGIN READ
  ONLY … ROLLBACK`, refuses what isn't a read before anything runs, and
  runs it with `supabase db query --linked`.
- On Hatedate's 88 replayed asks, the pack asks on 22: the 2 writes, and 20
  it can't tell (the 2 rollback probes among them); 46 now pass, and 20 are
  unreplayable. The fixture and its test ship with the pack.

### Upgrade (optional)
- **Claude Code:** `.claude/settings.json` is project-owned, so `update`
  doesn't wire prod-guard there. Add it under `PreToolUse`: a handler
  `node "$CLAUDE_PROJECT_DIR/.ssdd/hooks/prod-guard.mjs"` in the `Bash`
  entry, and an entry with `"matcher": "mcp__.*"` running the same command
  (see `adapters/claude-code/settings-hooks.json`). Cursor's
  `.cursor/hooks.json` updates itself.
- **Packs:** `update` installs no pack by itself. Run `status`, then
  `update --packs supabase` where it says the repo matches.
- **Selftests:** `node --test .ssdd/hooks/*.selftest.mjs
  .ssdd/packs/*/*.selftest.mjs`.

## [3.1.1] — 2026-10-20

The five minor issues Part 3's final review deferred. Nothing to do by hand.

### Fixed
- `convention-lint` took an added line that starts with `++ ` for a file
  header, and skipped the rest of that file's added lines.
- `convention-lint` flagged an old violation on a file's last line again
  when an edit added or dropped the trailing newline.
- During a merge, `--stamp --files` refused a merge-clean path as "not
  staged, or not routed"; it now says the path matches git's own merge and
  is owed by no one.
- The delta command cut blob ids to 12 characters; it prints the full ids.
- When nothing is owed during a merge, `--check` now prints the merge line
  the block message has.
- A selftest threw on Linux, where `git init` leaves `core.ignorecase`
  unset, so `git config` exits 1. CI failed on `v3.1.0` for that reason
  alone; the hooks were unaffected.

## [3.1.0] — 2026-10-20

v3 Part 3, a cheaper gate: keep every block that catches a real mistake and
stop charging for the ones that don't; see `SPEC.md` → v3 → Part 3. Nothing
to do by hand: a repo that wants the untracked-file block back sets
`preCommit.blockUntracked`.

### Changed
- **A merge of the default branch owes only its resolutions.** While such a
  merge is stopped (a conflict, or `--no-commit`), a staged file equal to
  git's own merge of the two sides (`git merge-tree --write-tree`, git 2.38
  or later) owes no review. Conflict resolutions and edits made during the
  merge are owed as usual. Merging another branch, an octopus merge, or older
  git judges every file, as before. On prizma's four SKIP'd merges, the
  routed files owed go from 120 to 1.
- **A re-review gets the change, not the file.** When a file changed after a
  reviewer stamped it, the block message gives `git diff <stamped blob>
  <staged blob>` under that reviewer, and that diff is the reviewer's input.
  The stamp format doesn't change.
- **`review-gate.mjs --check [--repo <path>]`** prints what the index owes
  without committing, and exits 1 when a commit would be blocked. It writes
  nothing and runs in both stamping modes. Use it instead of a probe commit.
- **A chained `git add` of unrouted files passes.** `git add docs/x.md &&
  git commit` is allowed when every path is a file that exists now (or a
  tracked file being deleted) inside the repo, and no reviewer is routed to
  it. A path is routed by its spelling on disk. Still refused: options
  other than `-f` / `-v`, directories, globs, pathspec magic, expansions, a
  subshell, another git command before the commit other than a read
  (`status`, `diff`, `log`, `show`, `rev-parse`, `ls-files`), and chained
  `rm`, `mv`, `restore` and `update-index`. Of Hatedate's chained docs
  commits, 70 of 88 would now pass; none that added a routed file would.
- **Command shapes are judged only in an SSDD repo.** The harness gate
  resolves the target repo and loads its config first, so a scratch repo
  with no `.ssdd/config.json` passes chained staging, `commit -a` and `commit
  <path>`. An unresolvable target still fails closed: `$VAR`, `cd -`, and
  now also a `pushd`, a `popd`, a `builtin cd` or a `cd` with an option
  before the commit (v3.0.0 judged the starting repo there).
- **Untracked files are a warning.** The pre-commit lists them, at most 10,
  and the commit lands. `preCommit.blockUntracked: true` in
  `.ssdd/config.json` restores the block; a `preCommit` that isn't an object
  is a config error. The check moved from the shell into `work-state.mjs
  --staged`.
- **git-guard lets a read of `core.hooksPath` through.** `git config
  core.hooksPath`, with `--get`, a scope or the `get` subcommand, and inside
  `$(…)`, passes. A value after the key, a write option or its abbreviation,
  and anything the shell expands before the key are still writes. Each `git
  config` in a call is judged on its own.
- **convention-lint lints the lines a change adds.** `--staged` lints the
  `+` lines of the staged diff, with renames detected. The edit hook lints
  the lines added since `HEAD`. A new file and files named on the command
  line are linted whole.

### Fixed
- `convention-lint --staged` read the file on disk, not the staged content,
  and skipped a staged file whose name has non-ASCII letters.
- git-guard judged only the first `git config … core.hooksPath` in a call.
- The command tokenizer split `2>&1` and `&>file` at the `&`.

## [3.0.0] — 2026-10-20

v3 Parts 1 (work state) and 2 (onboarding existing repos); see `SPEC.md` →
v3.

### Added
- **The work-state view** (`.ssdd/hooks/work-state.mjs`). It lists every open
  plan across the default branch (`origin/HEAD` as last fetched, else `main`),
  other branches and worktrees: status, next task from its ledger, criteria
  verified and deferred, open questions. It flags a plan that says IN PROGRESS
  on the default branch while no branch is working on it, reports plans that
  share a number, and groups status words outside the six. It never fetches
  or edits a plan.
- **Session start.** Claude Code's `SessionStart` hook and Cursor's
  `sessionStart` run it (`--session-start`: at most 12 lines and 1.5 KB,
  always exit 0). Cursor's always-applied rule and the AGENTS template also
  tell the agent to run it, since Cursor may drop hook context.
- **The close check** (`--staged`, run by the pre-commit hook). A staged plan's
  Status must be DRAFT, IN PROGRESS, BUILT, SHIPPED, SUPERSEDED or ABANDONED.
  BUILT or SHIPPED needs a Verification entry for every `AC` ID (`DEFERRED
  (operator): …` counts) and the plan's ledger staged. Plans with no IDs are
  noted and pass. A plan a merge brings in unchanged is skipped, since it was
  judged where it was committed. The check runs on the repo git runs the hook
  in.
- **Tracked Superpowers ledgers.** `install` and `update` ship
  `.superpowers/sdd/.gitignore`, which keeps each plan's `progress.md` in git
  and the rest of Superpowers' workspace ignored. Superpowers' own `*`-only
  file is replaced; an edited one is left. `status` warns when a parent
  ignore rule (for example `.superpowers/` in the root `.gitignore`) hides the
  ledgers.
- **`paths`** in `.ssdd/config.json`: `plans`, `specs` and `ledgers`,
  defaulting to `.ssdd/plans`, `.ssdd/specs` and `.ssdd/ledgers`. The view,
  the close check, `--next-plan` and the migration read them; `install`
  creates the folders they name.
- **The plan migration**, for a repo whose plans predate v3. `work-state.mjs
  --migrate` rewrites criteria to `- **AC1** — …` (IDs kept, ID-less ones
  numbered after the highest) and prints each plan's to-do. `/migrate-plans`
  is the agent pass: entries cite their IDs from the plan's own record,
  Status words become one of the six (checked against git, the old text
  kept), references gain IDs, and a criterion nothing closes gets `NOT
  RECORDED (migrated <date>)`. `--migrate-check <ref>` is its floor: every
  removed line kept under one of its IDs (a ❌, ☐ or `[ ]` still saying not
  met), nothing left to do.
- **Onboarding lines.** The view, `status` and `update` say `N plans in the
  old format: run /migrate-plans` and `/skills-audit hasn't run here` until
  each step is done. `skills-audit.mjs record` sets `"audited"` in
  `.ssdd/skills.json`; `/skills-audit` ends every run with it.
- **`work-state.mjs --next-plan`**: the next free plan number across every
  worktree and ref, read from `paths.plans`. `/new-plan` uses it.

### Changed
- The pre-commit untracked-file block skips `.superpowers/sdd/*/progress.md`
  (Superpowers creates it before the first task's commit); the close check
  reminds to stage it instead.
- Templates: criteria are `- **AC1** — …` with no checkbox; Verification
  entries cite the IDs, with a `DEFERRED (operator)` form. The ledger
  template's finished example row is ticked.
- The plan parser reads what prizma writes: IDs with a letter (`AC8b`),
  `[~]` and `[-]` checkboxes on criteria, and Verification entries ticked
  `[x]` or `[~]`. An unticked `- [ ] **AC1** — …` is still no entry.
  Criteria are the top-level items of the criteria section (a sub-bullet
  naming an ID isn't one), a line headed by a run of IDs (`AC1–AC3`) is no
  ID's entry, and a `##` line inside a code fence starts no section. A `NOT
  RECORDED` entry counts as an entry, not as verified; open plans show their
  not-recorded count.
- SDD.md, the templates, `/new-plan` and the AGENTS template name the
  folders by setting ("the plans folder (`paths.plans`, default
  `.ssdd/plans`)").
- `update` ends with each crossed version's `### Upgrade` section from this
  file, oldest first; a `+sha` target also counts sections headed
  `unreleased`.

### Upgrade
- Run `/migrate-plans` once, in a repo with existing plans: it formats them
  for v3 in one commit (`node .ssdd/hooks/work-state.mjs --migrate` is its
  first step). Until then the session view says how many plans are in the
  old format.
- Claude Code: `.claude/settings.json` is project-owned, so add the
  `SessionStart` entry from `adapters/claude-code/settings-hooks.json`
  (`update` prints the template diff).
- Run `/skills-audit` if it never ran here; `update` and `status` say so.

## [2.7.0] — 2026-10-17

Fixes from user reports, and `install` / `update` now arm the pre-commit
hook. No manual steps.

### Fixed
- **Completion stamps work in the Claude Code desktop app.** There a
  subagent ends by calling `SubagentHandback`, and its report (with the
  verdict line) is that call's `message`; `last_assistant_message` is
  empty, so every review was refused as "ended without a verdict line" and,
  with `stamping: "hooks"`, routed files couldn't be committed. The
  `SubagentStop` hook now reads the handback from the subagent transcript
  and parses it first. A handback followed by a new prompt (a resumed
  agent) doesn't count; a handback without a verdict is refused even if
  `last_assistant_message` has one. The CLI path is unchanged.
- **An absolute `core.hooksPath` in a worktree is no longer called
  dormant.** Pointed at the main checkout's `.githooks`, every linked
  worktree runs that copy of `pre-commit`, which still gates the
  worktree's own diff. `status` and the gate said "dormant"; now only
  `status` prints a note suggesting the relative form, run once since the
  setting is shared. A path with no `pre-commit` under it is still dormant.

### Changed
- **`install` and `update` arm the pre-commit hook.** They set
  `core.hooksPath` to `.githooks` when it's unset, or when it's an absolute
  path to a checkout's `.githooks` (so each worktree runs its own copy),
  and print `armed`. Any other value (`.husky`, `.git/hooks`), or an unset
  one with a real hook in `.git/hooks` (the `pre-commit` framework,
  lefthook), is left alone and the manual step stays: setting it would
  stop those hooks. Only at the top of a work tree that has
  `.githooks/pre-commit`. git-guard still blocks the agent from writing
  `core.hooksPath` directly. `status` says when rerunning `update` would fix
  it. To arm an existing install, rerun `update`.

### Docs
- `adapters/claude-code/README.md`: desktop-app worktree sessions load
  agents, skills and hooks from the main checkout (`--project-config-root`),
  so SSDD must be on its branch for them to run there.

## [2.6.1] — 2026-10-14

Fixes from the v2.6 review. A manual step only if `.ssdd/config.json` has
a section of the wrong type (see below): the gate now blocks every commit
until it's fixed, and `ssdd status` prints the key.

### Fixed
- **A `"root"` key in `.ssdd/config.json` no longer moves the repo root**
  the hooks use. The loader sets `root` after the file's own keys.
- **A section of the wrong type is a broken config.** A `reviewGate` or
  `gitGuard` that isn't an object (`null` and arrays included), or a
  `routing` that isn't a list of objects (`{}`, `["^src/"]`, `[null]`), now
  fails closed with a message naming the key. Before, it loaded: a string
  was spread into index-keyed characters, and a string route matched
  nothing. git-guard drops only the bad section and keeps the rest, so its
  `extraRules` stay on.
- **The gate's broken-config message fits every case.** It said "Fix the
  JSON" and "is not valid JSON" even when the file couldn't be read. It now
  says the config can't be used; the loader's error says why.

## [2.6.0] — 2026-10-12

Brings the gate back to its threat model: it keeps a cooperating agent on
the process and isn't a sandbox. A new evasion shape is out of scope unless
an agent was seen using it in a real project.

### Removed
- **Shell-wrapper unwrapping**, added in v2.1.1. The harness hooks no longer
  judge `bash -c '…'`, `eval "…"`, a heredoc fed to a shell or `… | sh` as if
  typed directly. The pre-commit layer still blocks the commit. Runner
  prefixes (`sudo`, `env`, an absolute `git` path) are still recognized by
  git-guard and Cursor's hook.
- **The HEAD ∪ staged config** (v2.5). The working-tree `.ssdd/config.json`
  applies, so an edit takes effect at once, in both layers and in git-guard.
  A broken config is fixed in place, with no commit needed.
- **`gate-reviewer` routed by default.** The shipped `config.example.json`
  no longer routes it, and `status` no longer lists unrouted gate files. The
  reviewer still ships and `install` still links it; its route is the opt-in
  snippet in `reviewers/gate-reviewer.md`.

### Changed
- **The review gate's Claude Code hook starts only on git commands**:
  `"if": "Bash(git *)"` on its PreToolUse(Bash) entry. It still runs for
  `git -C <worktree> commit`. `/usr/bin/git`, `env …` / `sudo …` runners and
  shell wrappers now reach only the pre-commit layer. git-guard,
  convention-lint and the SubagentStart / SubagentStop hooks are unfiltered.
- README → Known limitations opens with the threat-model rule and says what
  the harness hooks don't see.
- Kept: a config that isn't valid JSON still blocks, the dormant-hook note,
  per-file and completion stamps, `stamping: "hooks"`, `reviewerModels`, and
  v2.1's refusal of commits the gate can't see.

### Upgrade
`update` doesn't touch `.claude/settings.json`. Add the `if` line to the
review gate's PreToolUse(Bash) handler:

```json
{
  "type": "command",
  "if": "Bash(git *)",
  "command": "node \"$CLAUDE_PROJECT_DIR/.ssdd/hooks/review-gate.mjs\""
}
```

A repo that pasted the 2.5 `gate-reviewer` route into `.ssdd/config.json`
may keep it or drop it. No other step.

## [2.5.0] — 2026-10-09

Closes the four gate weaknesses README → Known limitations still listed.

### Added
- **`gate-reviewer`.** It reviews changes to the gate itself (routing,
  gate settings, hook wiring, hook scripts, reviewer checklists, process,
  instruction files) for anything that loosens it without the owner's
  recorded go-ahead. The shipped config routes the gate's own files to it.
- **`status` says whether the gate is armed:** it lists gate files no route
  covers, warns when the pre-commit hook is dormant (`core.hooksPath` isn't
  `.githooks`), and names a config that isn't valid JSON. The exit code is
  unchanged.
- **The harness gate notes a dormant pre-commit hook** on every commit, in
  its block message and its allow result.
- `install` suggests a `"prepare"` script when the target has a
  `package.json`.
- **CI:** every selftest runs on Node 18 and 24 for pushes to `main` and PRs.

### Changed
- **A commit is judged by HEAD's config and the staged one**, the stricter of
  the two: routes from both, `stamping: "hooks"` if either says so, both
  `reviewerModels` lists, a `gitGuard` block off only when both turn it off.
  The working-tree file is read only when neither exists. So **a config edit
  takes effect once it's committed**, and an uncommitted edit changes
  nothing. git-guard reads the same pair.
- **A config that isn't valid JSON blocks** (pre-commit exit 1, harness
  deny, `--stamp` refused) instead of disarming the gate. A broken HEAD
  config with a valid staged one only warns, so the fix can land.
  convention-lint reports a broken config or a rule regex that doesn't
  compile instead of skipping silently.

### Upgrade
`update` doesn't touch `.ssdd/config.json`, so add the route by hand (drop
any path you don't want reviewed), then commit it:

```json
{ "reviewer": "gate-reviewer",
  "paths": ["^\\.ssdd/(config\\.json$|hooks/|reviewers/|process/)", "^\\.githooks/", "^\\.claude/(settings\\.json$|agents/|rules/)", "^\\.cursor/(hooks\\.json$|rules/)", "^(AGENTS|CLAUDE)\\.md$"] }
```

`status` lists the gate files still unrouted. That commit is the first one
`gate-reviewer` reviews.

## [2.4.0] — 2026-10-06

### Added
- **`/skills-audit`.** It picks the stack's best-practice skills without
  installing them blindly. A catalog (RN/Expo, Next.js/React: Software
  Mansion, Callstack, Expo, Vercel) maps stack signals to skill sources,
  with hazards that belong to the source and the sha its audit read.
  - `skills-audit.mjs` lists candidates, sha drift, name clashes and skills
    already present.
  - `collisions <dir>` checks a source's code samples against the repo's
    `lint` rules.
  - The skill reads each source at a pinned sha against the repo's rules
    and reviewers, then proposes adopt / cherry-pick / refresh /
    do-not-install / skip.
  - On approval it records each verdict by sha. It never installs a plugin
    itself; it prints the command.
  - In Claude Code it also runs `claude-automation-recommender` when
    `claude-code-setup` is enabled, and otherwise says how to enable it.
- **`.ssdd/skills.json`:** a project-owned ledger, seeded by `install` and
  never touched by `update`.
- **`status <repo> --skills`** reports ledger sources that moved upstream
  (`current`, `moved`, `unreachable`, `never pinned`). It's network on
  request only and never changes the exit code.

### Changed
- `performance-reviewer` and `/new-reviewer` look in `.ssdd/skills.json`
  too.
- `--skills` is a flag: it doesn't take the next argument as a value.

### Upgrade notes (from 2.3.x)
- `update` adds `.agents/skills/skills-audit/` and seeds
  `.ssdd/skills.json`.
- If your repo already records vendored skills in `skills-lock.json` or a
  VERSIONS table, run `/skills-audit` once to move those decisions into the
  ledger by sha. The other files can stay.
- `claude-code-setup` is not enabled by the settings template. Enable it
  per repo if you want the recommender.

## [2.3.2] — 2026-10-06

### Fixed
- **SSDD's hook tests no longer break a project's test runner.** They were
  installed as `.ssdd/hooks/*.test.mjs` and written with `node:test`.
  Vitest's default include collected them and failed ("No test suite
  found"), which would have broken the first injected project's
  `npm run check`.
- The tests are now `*.selftest.mjs`, which no default pattern of vitest,
  jest, playwright, `node --test`, bun or deno matches. A new test keeps it
  that way. Run them with `node --test .ssdd/hooks/*.selftest.mjs`.

### Upgrade notes (from 2.3.x)
- `update` removes the old `*.test.mjs` hook tests (unless you edited them)
  and adds the `*.selftest.mjs` ones. If you excluded `.ssdd/hooks/**` from
  your test runner as a workaround, you can drop that.
- A repo that wrote its own hook tests under `.ssdd/hooks/` before v2 keeps
  them, since `update` only manages its own files. They test the old hooks;
  delete them in favor of the selftests.

## [2.3.1] — 2026-10-05

### Changed
- **Reviewer files no longer pin a model.** `.ssdd/reviewers/*.md` are
  harness-neutral: the same files serve Cursor, where a session may run
  Grok, Composer, GPT or Claude. A Claude model id there means nothing, or
  the wrong thing. The harness and session choose the model, and
  `/new-reviewer` no longer adds one. `effort: medium` stays on the
  mechanical lenses; it's a level, not a vendor id.
- **`reviewGate.reviewerModels` is opt-in** and unset in the example
  config. Only Claude Code's completion-stamp hook can check it, so it never
  affects Cursor. A Claude-based project that wants the floor sets
  `["opus>=5.5", "sonnet>=5.5"]`. Reviewers then use the session's model, so
  run the session on one of those.

### Upgrade notes (from 2.3.0)
- `update` removes the `model:` lines from the framework reviewers. Add
  `reviewGate.reviewerModels` to `.ssdd/config.json` yourself if you want
  the floor.

## [2.3.0] — 2026-10-05

### Added
- **Completion stamps (Claude Code).**
  - The review gate also runs on `SubagentStart` / `SubagentStop`. A routed
    reviewer's start snapshots the staged keys of its files. Its stop stamps
    the ones still unchanged, if the final message ends with a verdict
    (CLEAN / SECURE / `N ISSUE(S)` / `N RISK(S)`) and every turn ran on an
    allowed model.
  - `NO DIFF`, a missing verdict, a disallowed model, or a file edited
    during the review all leave the file owed.
  - Stamps record `by: "hook"`, the verdict, the issue count and the model.
    Start and stop are paired by `agent_id`; parallel stops write under a
    lock.
- **`reviewGate.stamping`:** `"manual"` (default) or `"hooks"`. In hooks
  mode git-guard denies `review-gate.mjs --stamp`, including when wrapped in
  a shell, and any Bash reference to `.git/ssdd-review-*`. The block message
  says to dispatch the reviewers.
- **`reviewGate.reviewerModels`:** a completion stamp lands only if every
  turn of the review ran on an allowed model. An entry is a family
  (`"opus"`), a family with a version floor (`"sonnet>=5.5"`), or a
  substring of the model id. The example config is
  `["opus>=5.5", "sonnet>=5.5"]`: Sonnet and Opus 5.5 and later. Older
  versions, Haiku and Fable are refused. The check reads the subagent
  transcript, because a spawn can override the frontmatter model.
- **Reviewer models pinned by full id:** `claude-opus-5-5` on security and
  resilience; `claude-sonnet-5-5` on performance, convention-compliance and
  docs-sync. The domain template defaults to `claude-sonnet-5-5`. Full ids,
  because aliases resolve per CLI version: on Claude Code 2.1.263 `sonnet`
  meant `claude-sonnet-5`, which the 5.5 floor refused. CLIs that don't
  list the id print an `unrecognized_model` warning and still run it.
- **Refusals are visible:** a completion stamp refused for a missing verdict
  or a disallowed model is recorded in the stamp file's `refused` map. The
  gate's block message prints it (`! <reviewer>: …`), since the
  orchestrating agent never sees the hook's stderr. A later good review
  clears it.
- **Edit/Write guard:** git-guard as PreToolUse(Edit|Write) denies the Edit
  and Write tools on `.git/ssdd-review-*` in every mode.
- **Triage note:** a commit whose files a reviewer flagged, unchanged since,
  passes with a "triaged?" note (the PreToolUse `additionalContext`, and
  stderr in pre-commit).
- **`/new-reviewer` skill:** proposes lenses from the stack, the code no
  reviewer covers, and bug classes that recur in the ledgers. It scaffolds
  an approved one from the domain template (route with a `$comment`, model,
  effort, symlink). `coverage.mjs` lists unrouted files and tests a
  candidate route's regexes.
- 20 tests in `review-stamp.test.mjs` with payloads shaped by a live probe
  of Claude Code 2.1.263.

### Upgrade notes (from 2.2)
- `.claude/settings.json` is yours; `update` prints the template diff. Add
  three entries:
  - PreToolUse `Edit|Write|MultiEdit|NotebookEdit` → `git-guard.mjs`
  - `SubagentStart` → `review-gate.mjs`
  - `SubagentStop` → `review-gate.mjs`
  
  Reload the session.
- `.ssdd/config.json` is yours. To enforce models, add
  `reviewGate.reviewerModels` (e.g. `["opus>=5.5","sonnet>=5.5"]`). To make completion
  stamps the only way for the agent, add `"stamping": "hooks"`. Cursor-only
  repos stay `manual`.
- Reviewers gain `model:` lines. If you edited a reviewer's frontmatter,
  expect a small merge there.
- Your own domain reviewers keep their models; add `model: sonnet|opus` to
  each.

## [2.2.0] — 2026-10-05

Text cut for Claude 5-generation models (framework half of
`docs/model-era-review.md`). There are no mechanism changes; hooks, block
messages and config are as in 2.1.1.

### Changed
- **AGENTS template** (always loaded): 96 → 58 lines. It now carries the
  gate as a pointer instead of a procedure, one evidence rule instead of
  three verification principles, a two-line git section, and an empty
  **Gotchas** section, which is where its tokens are best spent.
- **SDD.md §4** is the one place the gate procedure is written out (with
  the hook's block message). The cleanup skill and the Cursor rule point
  there.
- **Principles 1–3 merged** into one evidence rule ("check each claim
  against a tool result from this session; say what isn't verified").
  Added: effort follows the stakes.
- **§5:** the gate and the final review are the review rounds. Don't start
  others unless asked.
- **§7:** run `/doctor prompt-audit` when instructions, skills or reviewers
  change, or when a new model generation is adopted.
- **new-plan** points to SDD.md §2 instead of restating it, 51 → 37 lines.
  The clarify-pass checklist is now "kinds that have bitten before".
- **Descriptions** for every reviewer and skill are 300 chars or fewer, in
  third person, with no route lists. Resilience went from 490 to 289.
- **Reviewers:**
  - `effort: medium` on docs-sync and convention-compliance; the others
    inherit the session's level
  - incident stories cut to a clause
  - capitals used for emphasis made normal case
- README: a "When a new model generation ships" checklist.

### Upgrade notes (from 2.1)
- `update` merges the framework files. `AGENTS.md` is yours, so it prints
  the template diff instead. Worth porting by hand:
  - replace the gate procedure with the four-line pointer
  - merge the three verification principles into the one evidence rule
  - add the "reviews happen at the gate and the final review" line
  - add a Gotchas section
- If you customized a reviewer's description to list its routes, expect a
  conflict there. The routes already live in `.ssdd/config.json`.

## [2.1.1] — 2026-10-05

### Fixed
- A command wrapped in a shell passed both hooks:
  `bash -c 'git commit -anm x'`, `sh -lc …`, `eval "…"`, `bash <<EOF`
  scripts, and `echo '…' | sh`. With `-n` that skipped the pre-commit
  layer too. git-cmd.mjs now flattens wrapped scripts in execution order
  (`flatten`, `expandWrappers`, depth 3), and both hooks judge them as if
  typed directly.
- The gate scanned only the first commit in a call:
  `git commit -m x; git commit -am y` passed. Every commit is now
  checked. One call that commits to two different repos is refused.
- Runner prefixes (`sudo`, `env -i`, `command`, `nohup`, `time`, `exec`,
  `nice`) and an absolute git path no longer hide a git command from the
  gate's checks or from the `core.hooksPath` rule.
- 14 more git-guard cases and 19 more gate cases. Against the v2.1.0 hooks
  they fail 18 and 15 tests respectively.

## [2.1.0] — 2026-10-05

**Agents must now stage and commit in separate tool calls.** The harness
review gate runs before the command, so it reads the index as it is now. It
therefore refuses commits whose content it can't see: `git add … && git
commit` in one call, `commit -a/-i/-o`, and `commit <pathspec>`. Skills or
habits that chain `git add x && git commit` will be blocked with a message
saying what to do instead.

### Added
- `mechanisms/hooks/git-cmd.mjs`: one shared command grammar (skeleton,
  separator-bounded flag rules, `splitCommands`, `gitInvocation`) for
  git-guard and review-gate. Ported from the original source project's
  hardened hooks.
- review-gate judges the repo a commit targets. It starts from the tool
  call's `cwd`, `cd` moves it and `git -C` composes on it. It fails closed
  on `$VAR`, `$(…)`, `cd -`, or a directory that isn't a repo.
  `--stamp … --repo <path>`, and the block message prints `--repo` when
  needed.
- Route `exclude` (per route) and `reviewGate.exclude` (all routes).
- Reviewers answer `NO DIFF — scope not provided` instead of `CLEAN` when
  given nothing to review.
- Test suites: `review-gate.shapes.test.mjs` (89 cases, including a real
  worktree) plus 21 more git-guard cases. Against the v2.0.0 hooks they fail
  64 and 8 cases respectively.

### Changed
- review-gate harness mode prefers the payload's `cwd` over
  `CLAUDE_PROJECT_DIR`. In v2.0 a `git -C <worktree> commit` was judged
  against the main checkout's index.
- `--pre-commit` uses git's cwd and ignores `SSDD_PROJECT_DIR` /
  `CLAUDE_PROJECT_DIR`.
- What counts as a commit is now `git [global options] commit`, so
  `git log | grep commit` no longer is one.
- In harness mode, a staged diff the gate can't evaluate (e.g. a bad regex
  in config) now blocks with the error instead of allowing.

### Fixed
- git-guard: every rule's flag scan stops at its own command, so
  `git commit -m x && git log -n 3` is no longer `commit -n`.
  `core.hooksPath` is matched case-insensitively, quoted or bare, after
  `VAR=value` prefixes, and via `GIT_CONFIG_PARAMETERS` /
  `GIT_CONFIG_KEY_<n>`.
- The example force-push rule stops at its own command
  (`git push origin main && echo +done` was blocked).

### Upgrade notes (from 2.0)
- `update` merges everything. Port the force-push `pattern` from the
  printed config-template diff (`[^\n]*` → `[^;&|\n]*`). Optionally add
  `reviewGate.exclude`.

## [2.0.0] — 2026-10-05

Back-port from the first injected project (~38 plans of real use), plus
versioned updates.

### Added
- `bin/ssdd.mjs` with four commands: `install`, `update`, `adopt`, `status`.
  `.ssdd/ssdd.lock.json` records the version, commit, adapters, and each
  framework file's source path and sha256. `update` three-way merges every
  framework file, so project edits survive, upstream fixes land, and real
  conflicts get standard markers.
- Review gate v2:
  - stamps per reviewer × per routed file × staged blob pair
  - `--stamp … --files …` for re-review rounds that only cover the files
    that changed
  - a block message naming what each reviewer still owes
  - a `reviewGate.maxRoutedFiles` oversize warning
- Hook stdin works with both Claude Code and Cursor payloads, and the hooks
  always print a JSON permission body.
- Cursor adapter (`adapters/cursor/`).
- Skills: `cleanup` and `docs-drift-audit`, alongside `new-plan`.
- Templates:
  - handover template
  - `## Clarify pass` in the plan template
  - `Execution:` and `## Rulings` in the ledger template
  - BUILT and SUPERSEDED statuses
- Process: ledger rows that claim a fix are verified against the staged
  file; every reviewer is told what input to review; plan numbers are
  checked across branches.
- Zero-dependency test suites: `node --test bin/*.test.mjs mechanisms/hooks/*.test.mjs`.

### Changed
- `inject.sh` is now a shim for `bin/ssdd.mjs install`. Content comes from
  a git tag (the newest by default), not the working tree.
- Skills live in `.agents/skills/`. `.claude/skills/<name>` and
  `.claude/agents/<name>.md` are symlinks, not copies.
- `AGENTS.md` is the canonical instructions file. `CLAUDE.md` is
  `@AGENTS.md` plus Claude-only notes.

### Fixed
- git-guard:
  - `git commit -n` / `-anm` (short `--no-verify`) passed every gate
  - `-c core.hooksPath=…` and `git config core.hooksPath …` could disable
    the hooks
  - global flags (`git -C x add -A`) and bundled short flags (`-vA`)
    bypassed the bulk-add rule
- The example force-push rule blocked `--force-with-lease` (the alternative
  its own message recommends) and missed `-f` and `+refspec`.

### Upgrade notes (from 1.x)
1. A repo injected with the copy-based `inject.sh` has no lock. Run
   `node <ssdd>/bin/ssdd.mjs adopt <repo> --base v1.0.1 --to v2.0.0`, then
   commit, then `update <repo> --to v2.0.0`. Use `--base v1.0.0` if you
   injected before 2026-08-09 12:42. adopt moves v1 `.claude/skills/<name>`
   copies to `.agents/skills/` and swaps identical agent copies for
   symlinks.
2. Expect conflict markers where your project edited the same lines v2
   changed. Expect `<file>.ssdd-new` beside files you added yourself that v2
   now ships (skills, hook tests): keep yours or take ours, then delete the
   sidecar. The pre-commit's untracked-file check blocks commits until you
   do.
3. The stamp file is now version 2, so stamps made before the update read as
   none. Re-stamp once.
4. `.ssdd/config.json` is yours, so `update` prints the template diff instead
   of applying it. Port `reviewGate.maxRoutedFiles`, `gitGuard.blockHooksPath`
   and the corrected force-push rule.
5. Hook tests run with `node --test .ssdd/hooks/*.test.mjs`. Node 21+ needs
   the glob, not a bare directory.
6. Move project instructions into `AGENTS.md` and make `CLAUDE.md` start
   with `@AGENTS.md`.

## [1.0.1] — 2026-08-09
- Adapter docs: note the copy drift between `.ssdd/reviewers/` and
  `.claude/agents/`.

## [1.0.0] — 2026-08-09
- Initial extraction:
  - the process and templates
  - five reviewers
  - review-gate, git-guard and convention-lint
  - claude-code and generic adapters
  - copy-based `inject.sh`
