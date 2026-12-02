// SSDD's own invariants: the spec index, links and citations between its docs.
// Not installed into injected repos (bin/ never ships).
// Run: node --test bin/repo.selftest.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(REPO, rel), 'utf8');
// The repo's files: tracked, plus new ones git doesn't ignore.
const tracked = () => execFileSync('git', ['-C', REPO, 'ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n').filter((p) => p && existsSync(join(REPO, p)));
// GitHub's heading anchor.
const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
const headings = (text) => text.replace(/^```[\s\S]*?^```/gm, '').match(/^#{1,6} .+$/gm)?.map((h) => h.replace(/^#+ /, '')) ?? [];
// Markdown links and HTML href/src/srcset outside code: → [{ target, anchor }]. URLs are skipped.
function links(text) {
  const prose = text.replace(/^```[\s\S]*?^```/gm, '').replace(/`[^`\n]*`/g, '');
  const raw = [
    ...[...prose.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => m[1]),
    ...[...prose.matchAll(/\b(?:href|src|srcset)="([^"]+)"/g)].map((m) => m[1]),
  ];
  return raw.filter((t) => !/^[a-z][a-z+.-]*:/i.test(t)).map((t) => {
    const [target, anchor] = t.split('#');
    return { target, anchor };
  });
}

describe('the spec index', () => {
  const index = read('SPEC.md');
  const rows = [...index.matchAll(/^\| (v[\d.]+) \| \[[^\]]+\]\((docs\/specs\/[^)]+)\)/gm)].map((m) => [m[1], m[2]]);
  const files = () => readdirSync(join(REPO, 'docs/specs')).filter((f) => f.endsWith('.md')).map((f) => `docs/specs/${f}`);

  it('SPEC.md is an index of docs/specs/', () => {
    assert.ok(index.split('\n').length <= 60, `SPEC.md is ${index.split('\n').length} lines`);
    assert.deepEqual(rows.map(([, f]) => f).sort(), files().sort(), 'one row per file');
    for (const [, f] of rows) assert.match(read(f), /^# /, `${f} starts with its heading`);
  });

  it('every SPEC.md citation resolves', () => {
    const byVersion = new Map(rows);
    const re = /SPEC\.md`?\s*(?:→|,)?\s*(?:`#\s*|")?(v\d+(?:\.\d+)?)\b(?:[^\n]{0,20}?(?:→|,|\s)\s*Part (\d+))?/g;
    const bad = []; let checked = 0;
    for (const f of tracked().filter((p) => /\.(md|mjs)$/.test(p))) {
      for (const m of read(f).matchAll(re)) {
        checked++;
        const file = byVersion.get(m[1]);
        if (!file) bad.push(`${f}: ${m[0]} — no ${m[1]} in the index`);
        else if (m[2] && !new RegExp(`^## Part ${m[2]}\\b`, 'm').test(read(file))) bad.push(`${f}: ${m[0]} — no Part ${m[2]} in ${file}`);
      }
    }
    assert.deepEqual(bad, []);
    assert.ok(checked >= 30, `only ${checked} citations found`);
  });
});

describe('links', () => {
  it('every relative link resolves', () => {
    const docs = ['SPEC.md', 'README.md', 'BACKLOG.md', ...tracked().filter((p) => /^docs\/.*\.md$/.test(p) && !p.startsWith('docs/superpowers/'))];
    const bad = [];
    for (const f of docs) {
      for (const { target, anchor } of links(read(f))) {
        const rel = target ? normalize(join(dirname(f), target)) : f;
        if (!existsSync(join(REPO, rel))) { bad.push(`${f}: ${target} — missing`); continue; }
        if (anchor && rel.endsWith('.md') && !headings(read(rel)).some((h) => slug(h) === anchor)) bad.push(`${f}: ${target}#${anchor} — no such heading`);
      }
    }
    assert.deepEqual(bad, []);
  });
});

describe('Node floor', () => {
  // History keeps the floors it shipped with.
  const HISTORY = /^(CHANGELOG\.md$|docs\/specs\/|docs\/superpowers\/|docs\/handovers\/|\.superpowers\/)/;

  it('CI runs Node 22 and 24', () => {
    assert.match(read('.github/workflows/test.yml'), /^\s+node: \[22, 24\]$/m);
  });

  it('the README says 22', () => {
    const readme = read('README.md');
    assert.ok(readme.includes('node-%E2%89%A5%2022'), 'badge');
    assert.ok(readme.includes('Node ≥ 22'), 'text');
  });

  it('nothing outside history says an older floor', () => {
    const older = [/\bnode\b[^\n]{0,12}?(?:>=|≥|%E2%89%A5%20)\s*(?:1\d|20)\b/i, /\bNode (?:18|20)\b/, /node: \[18/];
    const bad = [];
    for (const f of tracked().filter((p) => !HISTORY.test(p) && !/\.(svg|png|jpg)$/.test(p))) {
      read(f).split('\n').forEach((line, i) => { if (older.some((re) => re.test(line))) bad.push(`${f}:${i + 1}: ${line.trim()}`); });
    }
    assert.deepEqual(bad, []);
  });
});

// → { name, description, block, manual } from a skill's or reviewer's
// frontmatter. manual: disable-model-invocation (only the user invokes it, so
// its description never loads).
function frontmatter(rel) {
  const fm = read(rel).match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const desc = fm.match(/^description:(.*)$/m)?.[1].trim() ?? '';
  return { name: fm.match(/^name: (.+)$/m)?.[1], description: desc, block: /^[>|]/.test(desc),
    manual: /^disable-model-invocation: true$/m.test(fm) };
}

describe('cleanup skill', () => {
  const FILE = 'skills/cleanup/SKILL.md';

  it('thin', () => {
    const bytes = Buffer.byteLength(read(FILE));
    assert.ok(bytes <= 3500, `${bytes} bytes`);
    const { name, description, block } = frontmatter(FILE);
    assert.equal(name, 'cleanup');
    assert.ok(!block, 'a plain one-line description');
    assert.ok(description.length <= 300, `description is ${description.length} chars`);
    assert.ok(!description.includes(': '), 'plain YAML value contains ": "');
    assert.ok(description.includes('/code-review'));
  });

  it('keeps what SSDD adds', () => {
    const text = read(FILE).replace(/\s+/g, ' ');
    for (const s of ['/code-review', 'effort', '--comment', '.ssdd/config.json', 'known list', 'docs-sync-reviewer',
      'ReportFindings', 'pkill -f', 'git stash', 'worktree', 'approve', 'NO DIFF']) assert.ok(text.includes(s), s);
  });

  it('every SDD.md section it cites exists', () => {
    // "§4" needs "## 4." in process/SDD.md.
    const cites = [...read(FILE).matchAll(/§(\d+)/g)];
    assert.ok(cites.length, 'no § citation found');
    for (const [cite, n] of cites) assert.match(read('process/SDD.md'), new RegExp(`^## ${n}\\. `, 'm'), cite);
  });
});

describe('text budgets', () => {
  const bytes = (rel) => Buffer.byteLength(read(rel));
  const skills = () => readdirSync(join(REPO, 'skills')).map((d) => `skills/${d}/SKILL.md`).filter((f) => existsSync(join(REPO, f)));
  const reviewers = () => readdirSync(join(REPO, 'reviewers')).filter((f) => f.endsWith('.md')).map((f) => `reviewers/${f}`);

  const packReviewers = () => readdirSync(join(REPO, 'packs')).flatMap((p) => {
    const d = join(REPO, 'packs', p, 'reviewers');
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => `packs/${p}/reviewers/${f}`) : [];
  });

  it('every skill and reviewer description is short and plain', () => {
    const bad = [];
    for (const f of [...skills(), ...reviewers(), ...packReviewers()]) {
      const { description, block } = frontmatter(f);
      if (block || !description) bad.push(`${f}: not a one-line description`);
      else if (description.length > 300) bad.push(`${f}: ${description.length} chars`);
      else if (description.includes(': ')) bad.push(`${f}: ": " in a plain YAML value`);
    }
    assert.deepEqual(bad, []);
  });

  it('a pack reviewer fits 5,000 bytes and is harness-neutral (3.9.0)', () => {
    assert.ok(packReviewers().length, 'no pack reviewer found');
    for (const f of packReviewers()) {
      assert.ok(bytes(f) <= 5000, `${f} is ${bytes(f)}`);
      const fm = read(f).split('---')[1];
      assert.doesNotMatch(fm, /^model:/m, `${f} pins a model`);
      assert.doesNotMatch(read(f), /ToolSearch|mcp__|claude-(opus|sonnet|haiku|fable)|\.claude\//, `${f} names a harness`);
    }
  });

  it('the AGENTS template is at most 45 lines', () => {
    const n = read('adapters/generic/AGENTS.md').split('\n').length - 1;
    assert.ok(n <= 45, `${n} lines`);
  });

  it('new-plan fits 1,500 bytes; the handover template 1,000', () => {
    assert.ok(bytes('skills/new-plan/SKILL.md') <= 1500, `new-plan is ${bytes('skills/new-plan/SKILL.md')}`);
    assert.ok(bytes('process/templates/handover-template.md') <= 1000, `handover is ${bytes('process/templates/handover-template.md')}`);
  });

  it('the skills the user calls by name are kept out of model invocation', () => {
    assert.deepEqual(skills().filter((f) => frontmatter(f).manual).sort(),
      ['skills/migrate/SKILL.md', 'skills/new-reviewer/SKILL.md', 'skills/skills-audit/SKILL.md']);
  });

  it('a default Claude Code install loads at most 5,000 bytes', () => {
    // AGENTS.md and CLAUDE.md load whole; skills and reviewers by description,
    // except a skill with disable-model-invocation. docs-drift-audit and
    // dependency-versioning are opt-in (--with); the template isn't an agent.
    const optIn = ['docs-drift-audit', 'dependency-versioning'];
    const descs = [...skills().filter((f) => !optIn.some((n) => f.includes(n)) && !frontmatter(f).manual), ...reviewers().filter((f) => !f.includes('template'))]
      .reduce((n, f) => n + frontmatter(f).description.length, 0);
    const total = bytes('adapters/generic/AGENTS.md') + bytes('adapters/claude-code/CLAUDE.md') + descs;
    assert.ok(total <= 5000, `${total} bytes`);
  });

  it('skills-audit fits 6,200 bytes, SDD.md 11,000', () => {
    assert.ok(bytes('skills/skills-audit/SKILL.md') <= 6200, `skills-audit is ${bytes('skills/skills-audit/SKILL.md')}`);
    assert.ok(bytes('process/SDD.md') <= 11000, `SDD.md is ${bytes('process/SDD.md')}`);
  });
});

describe('the backlog template', () => {
  it('has the five sections and the row form', () => {
    const text = read('process/templates/backlog-template.md');
    assert.match(text, /^# Backlog\n/);
    assert.deepEqual(text.replace(/<!--[\s\S]*?-->/g, '').match(/^## .+$/gm),
      ['## Now', '## Next', '## Later', '## Deferred review findings', '## Done']);
    const deferred = text.split(/^## /m).find((s) => s.startsWith('Deferred review findings'));
    for (const s of ['- [F12]', '[plan NN]', "doesn't exist", 'never how to exploit it']) assert.ok(deferred.includes(s), s);
  });
});

describe('one name for the backlog', () => {
  it('the process names BACKLOG.md', () => {
    const sdd = read('process/SDD.md');
    const section = (n) => sdd.split(/^(?=## )/m).find((x) => x.startsWith(`## ${n}. `)).replace(/\s+/g, ' ');
    assert.ok(section(3).includes('a row in `BACKLOG.md` before the plan closes'), '§3');
    assert.ok(section(7).includes('Update `BACKLOG.md` if the work affects readiness'), '§7');
    const followUps = read('process/templates/task-ledger-template.md').split(/^## /m).find((x) => x.startsWith('Follow-ups'));
    assert.ok(followUps.includes('BACKLOG.md'), 'ledger Follow-ups');
    for (const f of ['skills/new-reviewer/SKILL.md', 'reviewers/docs-sync-reviewer.md']) assert.ok(read(f).includes('BACKLOG.md'), f);
  });

  it('no shipped file uses the old names', () => {
    const shipped = tracked().filter((p) => /^(process|skills|reviewers|adapters|mechanisms)\//.test(p));
    const bad = shipped.filter((p) => /requirements[ /](production )?checklist|production-readiness checklist/i.test(read(p).replace(/\s+/g, ' ')));
    assert.deepEqual(bad, []);
  });

  it('the AGENTS template has the BACKLOG.md row', () => {
    assert.match(read('adapters/generic/AGENTS.md'), /^\| `BACKLOG\.md` \|/m);
  });

  it('the security reviewer on deferred rows', () => {
    const text = read('reviewers/security-reviewer.md').replace(/\s+/g, ' ');
    for (const s of ['BACKLOG.md', 'never the exploit path', 'docs/limitations.md']) assert.ok(text.includes(s), s);
    assert.ok(!text.includes('docs/BACKLOG.md'), 'cites SSDD\'s own backlog path');
  });
});

describe('README', () => {
  it('one page', () => {
    const n = read('README.md').split('\n').length - 1;
    assert.ok(n <= 120, `${n} lines`);
  });

  it('keeps the cited headings, each pointing at its detail', () => {
    const sections = read('README.md').split(/^(?=## )/m);
    for (const h of ['Quick start', 'Updating an injected repo', 'When a new model generation ships', 'Known limitations']) {
      const s = sections.find((x) => x.startsWith(`## ${h}\n`));
      assert.ok(s, h);
      assert.match(s, /\]\(docs\/(usage|limitations)\.md(#[\w-]+)?\)/, `${h} links its detail`);
    }
  });

  it("SSDD's backlog is at the root", () => {
    assert.ok(existsSync(join(REPO, 'BACKLOG.md')));
    assert.ok(!existsSync(join(REPO, 'docs/BACKLOG.md')));
    // The v3.6 spec and plan describe the move; this file's checks name the old path.
    const bad = tracked().filter((p) => !/^docs\/specs\/v3\.6\.md$|^docs\/superpowers\/plans\/2026-10-30-v3-6-backlog\.md$|^bin\/repo\.selftest\.mjs$/.test(p))
      .filter((p) => /\.(md|mjs)$/.test(p) && read(p).includes('docs/BACKLOG'));
    assert.deepEqual(bad, []);
  });

  it('the BACKLOG cites docs/limitations.md', () => {
    const backlog = read('BACKLOG.md');
    assert.doesNotMatch(backlog, /README → Known limitations/);
    assert.match(backlog, /docs\/limitations\.md/);
  });
});

describe('shipped text matches the defaults', () => {
  it('untracked files are a warning, never a block', () => {
    assert.doesNotMatch(read('mechanisms/config.example.json'), /blockUntracked/);
    const shipped = (p) => /^(process|skills|adapters|reviewers|mechanisms)\/.*\.(md|mdc)$/.test(p) || /^(README\.md|docs\/[^/]+\.md)$/.test(p);
    const bad = []; let said = 0;
    for (const f of tracked().filter(shipped)) {
      // A sentence ends at a stop before a space, so `preCommit.blockUntracked` doesn't end one.
      for (const s of read(f).replace(/\s+/g, ' ').split(/(?<=[.!?]) /)) {
        if (!/\buntracked\b/i.test(s)) continue;
        said++;
        if (/\bblock/i.test(s) && !/blockUntracked/.test(s)) bad.push(`${f}: ${s.trim()}`);
      }
    }
    assert.deepEqual(bad, []);
    assert.ok(said >= 2, `only ${said} sentence(s) on untracked files found`);
  });
});

describe('the outcome words (v3.5)', () => {
  it('SDD.md and the ledger template use them; SDD.md names --report', () => {
    for (const f of ['process/SDD.md', 'process/templates/task-ledger-template.md']) {
      const t = read(f);
      for (const w of ['fixed', 'wrong', 'intentional', 'minor', 'deferred', 'pre-existing']) {
        assert.match(t, new RegExp(`\`${w}\``), `${f} lacks \`${w}\``);
      }
    }
    assert.match(read('process/SDD.md'), /--report/);
    assert.match(read('process/SDD.md'), /maxRounds/);
  });
});

describe('installed selftests (3.9.3)', () => {
  it('a selftest that reads config.example.json skips where an install has none', () => {
    const files = [...readdirSync(join(REPO, 'mechanisms/hooks')).filter((f) => f.endsWith('.selftest.mjs')).map((f) => `mechanisms/hooks/${f}`),
      ...readdirSync(join(REPO, 'packs')).flatMap((d) => readdirSync(join(REPO, 'packs', d)).filter((f) => f.endsWith('.selftest.mjs')).map((f) => `packs/${d}/${f}`))];
    const bad = files.filter((f) => { const t = read(f); return /config\.example\.json/.test(t) && !/skip: !existsSync\(/.test(t); });
    assert.deepEqual(bad, []);
  });
});

describe('skills-audit routing (3.9.2)', () => {
  it('each adopted skill gets a load line under ## Skills in AGENTS.md', () => {
    const t = read('skills/skills-audit/SKILL.md').replace(/\s+/g, ' ');
    assert.match(t, /per adopted skill, one line in `AGENTS\.md` under `## Skills`/);
    assert.match(t, /`- Before <the work it covers>, load <name>\.`/);
  });
});

describe('review rounds (3.8.0)', () => {
  it('SDD.md: each dispatch is a new agent, one re-review per round of fixes', () => {
    const t = read('process/SDD.md').replace(/\s+/g, ' ');
    assert.match(t, /each a new agent: a resumed one re-reads its whole history/);
    assert.match(t, /one re-review per round of fixes, not per fix/);
  });
});

describe('reviewer contracts', () => {
  const REVIEWERS = ['convention-compliance', 'performance', 'resilience', 'security', 'docs-sync', 'gate'].map((n) => `reviewers/${n}-reviewer.md`)
    .concat('reviewers/domain-reviewer-template.md', 'packs/supabase/reviewers/supabase-security-reviewer.md');
  it('every reviewer reads git diff HEAD', () => {
    for (const f of REVIEWERS) {
      assert.match(read(f), /`git diff HEAD`/, `${f} does not read git diff HEAD`);
      assert.doesNotMatch(read(f), /git diff --(staged|cached)/, `${f} still reads git diff --staged`);
    }
  });
  it('docs-sync has the comment-only section', () => {
    assert.match(read('reviewers/docs-sync-reviewer.md'), /comment-only/i);
  });
  it('every reviewer answers open findings by ID and tags pre-existing ones (v3.5)', () => {
    for (const f of REVIEWERS) {
      const t = read(f).replace(/\s+/g, ' ');
      for (const want of ['`✅ [<id>] fixed`', '`❌ [<id>]', '`❌ [pre-existing]', 'N counts the `❌` lines', 'never report a listed one again']) {
        assert.ok(t.includes(want), `${f} lacks ${want}`);
      }
    }
  });
  it("the Supabase pack's reviewer keeps the generic invariants and leaves project facts to its project section (3.9.0)", () => {
    const t = read('packs/supabase/reviewers/supabase-security-reviewer.md').replace(/\s+/g, ' ');
    for (const want of ['RLS on every new table, in the same migration', '`WITH CHECK`', 'pins `search_path`',
      'Trigger functions revoke EXECUTE', 'comes from the validated token', 'client filters are not a security boundary',
      'An applied migration file is never edited', 'Grants live in the same migration', 'Proofs assert, never return rows',
      'as `authenticated`', 'the owner role bypasses RLS', '`⚠️ ADVISOR NOT RUN', 'sync-check.mjs', '## Project']) {
      assert.ok(t.includes(want), want);
    }
    assert.doesNotMatch(t, /keychain|security find-generic-password|fmgcpeohklpvaowqilye|is_pro|HateDate/i);
  });
  it("gate-reviewer's check 5 names the finding line --report parses", () => {
    assert.match(read('reviewers/gate-reviewer.md').replace(/\s+/g, ' '), /the verdict line or the finding line changed \(`--stamp --report` parses/);
  });
});
