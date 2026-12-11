# Using SSDD

The detail behind the [README](../README.md).

## How it works

The lifecycle (clarify pass, ledger, review gate, final review) is
[process/SDD.md](../process/SDD.md).

**Where the work is.** `node .ssdd/hooks/work-state.mjs` reads the plans,
ledgers and git across the default branch, other branches and worktrees, and
prints every open plan: its status, the next task, the criteria verified, and
any plan whose Status says IN PROGRESS while nothing is working on it. The
harness hooks print it when a session starts, so an agent opens knowing its
place. The pre-commit hook also checks a plan before it closes: BUILT or
SHIPPED is refused while an `AC` ID has no Verification entry or the plan's
ledger isn't staged. Superpowers' per-plan ledgers
(`.superpowers/sdd/<plan>/progress.md`) are tracked in git.

**Production changes go one way.** In both projects SSDD came from, that way
is the integrations that deploy on merge to `main`. `prod-guard.mjs` asks a
person before anything else that would change production, with a reason that
says which case it is: "writes to production outside the merge path" or
"can't tell what this does". Reads don't ask, and `| tail`, `2>&1` or `> file`
beside a command change nothing. What production means for a stack lives in a
**pack**, installed only where that stack is used: the
[Supabase pack](../packs/supabase/README.md) judges the CLI, `db query` by its
SQL, MCP tools, the HTTP APIs and `psql`, and adds `db-read`, a read path that
never asks. It also ships `supabase-security-reviewer` (RLS, grants,
`SECURITY DEFINER`, caller identity, proofs, the live advisors) and
`sync-check.mjs`, which checks the migration history before a merge: what
deploy-on-merge can't catch (an out-of-order version, an edited applied
migration, an undeclared early apply, a version applied out of band). A project adds its own rules (`productionGuard.extraRules`, e.g.
`vercel deploy --prod`).

**Onboarding a repo that predates v3.** `/migrate` runs once, in two halves on
one branch, each its own commit: plans first, then the backlog.

Plans written before v3 (checkbox criteria, criteria without IDs, Status words
like DONE): `work-state.mjs --migrate` does the mechanical half, an agent
cites each Verification entry's ID from the plan's own record and fixes Status
against git, a second agent checks it, and `--migrate-check` makes sure no text
was lost. Plans can live anywhere: `paths` in `.ssdd/config.json` names the
plans, specs and ledgers folders. The view, `status` and `update` list the
onboarding steps still open.

A backlog with another name: `install` and `update` (not `status` or the
view) name the file (`docs/TODO.md`, a `…requirements.md`) instead of seeding
`BACKLOG.md`, and `/migrate` moves it: a report first (the rename,
each section nested under the template's with its heading kept, the mentions
it rewrites by group, short names for the user to approve), then the move,
a check that every old line survives, and one commit. Plans go first because
that commit rewrites mentions in them, and the pre-commit checks them. A file
that isn't the backlog: copy the template to `BACKLOG.md`, and `update`
stops naming it.

## What's in the box

| Layer | Path | What it is |
|---|---|---|
| **Process** | [`process/`](../process/) | The lifecycle, principles, and plan / spec / ledger / handover / backlog templates. Pure markdown. |
| **Reviewers** | [`reviewers/`](../reviewers/) | Self-contained review checklists an agent *or a human* runs against a diff: security, performance, resilience, docs-sync, convention compliance, the gate's own files, and a template for domain reviewers. Frontmatter lets harnesses load them as subagents. |
| **Skills** | [`skills/`](../skills/) | `new-plan`, `new-reviewer`, `skills-audit`, `cleanup`, `migrate`, `docs-drift-audit` with `--with drift-audit`, and `dependency-versioning` with `--with dependency-versioning`, installed into the harness-neutral `.agents/skills/`. |
| **Mechanisms** | [`mechanisms/`](../mechanisms/) | Config-driven enforcement (review gate, git-guard, production guard, convention lint). The review gate runs in the git pre-commit and as a CLI, the same on every harness; git-guard, the production guard and the lint also run from Claude Code, Cursor and Antigravity hook payloads, for earlier checks. |
| **Packs** | [`packs/`](../packs/) | Knowledge for one stack, installed only where it's used: [`supabase`](../packs/supabase/README.md) (what reaches the production project, `db-read`, a reviewer, the pre-merge migration check). A pack's `reviewers/*.md` install beside the framework's in `.ssdd/reviewers/`; its `routes.json` routes are suggested, never written into the project's config. |
| **Adapters** | [`adapters/`](../adapters/) | Per-harness wiring for `claude-code/`, `cursor/`, `antigravity/`, and a `generic/AGENTS.md` every adapter shares. |
| **Installer** | [`bin/ssdd.mjs`](../bin/ssdd.mjs) | Installs a tagged release, writes a lock, and later three-way merges updates. |

## Setup

After `node ~/ssdd/bin/ssdd.mjs install /path/to/project`
([Quick start](../README.md#quick-start)):

With no adapter list it wires every harness SSDD has an adapter for
(`claude-code,cursor,antigravity`): each one's files sit unused under the
others, so switching harness needs no step. A harness whose hook file is
already the project's own is left out, and named. Name a list to install fewer, or
`generic` for none (`inject.sh /path/to/project` does the same). An existing
repo keeps its lock's list on `update`; `status` names a harness it lacks,
and `update <repo> --adapters claude-code,cursor,antigravity` adds it. It installs
the newest release: `process/`, `reviewers/` and the hooks into
`<project>/.ssdd/`, the git pre-commit hook, the skills, and each adapter's
wiring, and each pack the repo matches (`--packs a,b` or `--packs none`
overrides that). Optional parts install only when named: `--with
drift-audit` adds the drift-audit runbook and `/docs-drift-audit`, and `--with
dependency-versioning` adds `/dependency-versioning` for npm repos: the newest
version published at least 7 days ago, unless a newer one fixes a known
advisory, with a whole-tree age scan and peer check. It seeds the project-owned files (`.ssdd/config.json`,
`.ssdd/skills.json`, `AGENTS.md`, or `AGENTS.ssdd.md` to merge if one exists,
`BACKLOG.md`, `CLAUDE.md`, `.claude/settings.json`), writes the lock, and
prints what's left. A repo whose backlog has another name (a `.md` at the
root or in `docs/` named like `TODO`, `ROADMAP` or `…requirements`) gets no
`BACKLOG.md`: install and update name that file and point to
`/migrate`. Then fill in the per-project half:

1. **`.ssdd/config.json`**: reviewer routing (which staged paths need which
   reviewers; a route may carry a `$comment` and an `exclude`), lint rules,
   git-guard's `extraRules`, `reviewGate.maxRoutedFiles`, and `productionGuard`
   (the sanctioned `writePath`, the project's own `extraRules`, a pack's
   options). The mechanism is the framework, the regexes are the project. `gate-reviewer` is opt-in; its
   route snippet is in [reviewers/gate-reviewer.md](../reviewers/gate-reviewer.md).
2. **`AGENTS.md`**: merge `AGENTS.ssdd.md` in, with a **Documentation Map**
   listing every canonical doc, its purpose, and when it must change.
   `docs-sync-reviewer` enforces it per diff; the
   [drift-audit runbook](../mechanisms/drift-audit.md) (`--with drift-audit`)
   audits it periodically.
   `CLAUDE.md` only imports it.
3. **Domain reviewers**: run `/new-reviewer`. It proposes project-specific
   lenses from code no reviewer covers and bug classes that recur in your
   ledgers, then scaffolds the ones you approve from
   [the template](../reviewers/domain-reviewer-template.md).
4. **Best-practice skills**: run `/skills-audit`. It matches your stack
   against a small catalog (RN/Expo, Next.js/React), audits each source at a
   pinned sha against your rules, and records every verdict in
   `.ssdd/skills.json`. It never installs anything unasked.
5. **Arm the hook**: `install` and `update` set `core.hooksPath` to
   `.githooks` when it's unset or an absolute path to a checkout's
   `.githooks`. Any other value, or a real hook already in `.git/hooks`, is
   left alone (setting it would stop those hooks), and they print the
   command to run instead. The setting is per clone, so with a `package.json`, a
   `"prepare"` script running `git config core.hooksPath .githooks` arms
   the hook on every fresh clone.

Domain skills and rules (migration workflows, version policies, design-system
rules, platform conventions) stay per project: SSDD gives them a home and the
coupling discipline, the content is yours. Keep what the adapter injects into
session context small; instruction files have real load budgets (a 37KB
`CLAUDE.md` silently truncates in some harnesses).

## Updating an injected repo

Each injected repo commits `.ssdd/ssdd.lock.json`: the version and commit it
came from, its adapters, and every framework file's source and hash. **A repo
runs fully without the SSDD checkout**; only these commands need it:

```bash
node ~/ssdd/bin/ssdd.mjs status <repo>                 # version, local edits, update available, gate armed, hook wiring
node ~/ssdd/bin/ssdd.mjs status <repo> --skills        # also: upstream skill sources that moved
node ~/ssdd/bin/ssdd.mjs update <repo>                 # to the newest tag (--to <ref> to choose)
node ~/ssdd/bin/ssdd.mjs adopt  <repo> --base v1.0.1   # give a pre-lock install a lock
```

`update` refuses to run over uncommitted framework changes, then merges each
framework file three ways (your locked version, yours, the new release):

| Your file vs. … | Result |
|---|---|
| unchanged since install | replaced by the new version |
| edited, upstream unchanged | kept |
| both edited, different lines | merged (both edits kept) |
| both edited, same lines | conflict markers: resolve, then commit |
| you added a file the release now ships | `<file>.ssdd-new` beside yours: reconcile, delete it |
| removed upstream | deleted if you never edited it, else kept with a warning |
| its part turned off (`--with`) | all of the part's files deleted if you edited none, else all kept (still in the lock): `git rm` your edited ones and the next `update` removes the rest |

`update` keeps the packs the lock lists and never detects new ones; `status`
says when the repo now matches a pack it lacks, and `update --packs a,b`
adds or removes one. `install`, `update` and `status` print a pack's
suggested route while no route in `.ssdd/config.json` names its reviewer. It keeps the optional parts the lock lists too (a lock
from before 3.3.0 keeps the drift audit it has), and `update --with a,b|none`
sets the whole list: name every part to keep.

Project-owned files are never touched (one that's deleted is seeded again);
`update` prints how their templates
changed so you can port what you need, and ends with the
[CHANGELOG](../CHANGELOG.md) entries since your version, the manual Upgrade
steps they name, and the onboarding steps still open. Review with `git diff`
and commit, lock included.

Releases are annotated `vX.Y.Z` tags with semver adapted to a framework that
lives inside other repos: MAJOR needs manual steps in injected repos, MINOR
updates cleanly, PATCH is fixes.

## When a new model generation ships

Instructions tuned for one generation drift with the next (the Claude 5
review, now history: [docs/model-era-review.md](model-era-review.md)). In
each injected repo:

1. Run `/doctor prompt-audit` in Claude Code to flag instructions written for
   older models, contradictions, and dead references.
2. Re-run one recent plan's task on the new model and compare review rounds,
   findings, and tokens with the ledger's record.
3. Re-check effort levels: reviewers' `effort:` frontmatter and the session
   default.
4. Upstream what generalizes as a MINOR release.

## Releasing

Update `CHANGELOG.md` and `VERSION`, commit, then `git tag -a vX.Y.Z -m "…"`
and `git push origin main --follow-tags`. A tag alone doesn't reach GitHub's
Releases page: `gh release create vX.Y.Z --verify-tag --notes-file <that
version's CHANGELOG section>`.
