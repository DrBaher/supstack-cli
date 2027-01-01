import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { interactions } from './capabilities/interactions';
import { stack } from './capabilities/stack';
import { AUTHED_TOOLS } from './mcp-authed';
import { runProfileShow } from './profile';
import { runRecommend } from './recommend';
import { addToStack } from './storage';
import { logIntake, runTrackLog } from './track';

/**
 * Pharmacist rulings 197.3 and 197.2, on every authed and anonymous surface
 * the CLI and the MCP server render.
 *
 * The API sends two sentences about the caller's MEDICINES, once per response:
 * `meta.coverageNotice` (a medicine no row covers, such as pamidronate) and
 * `meta.medicineNotices` (the kidney precaution before each injected
 * bisphosphonate dose). The CLI printed the first on `interactions` only and
 * dropped both on `/me/stack`, `/me/track` and `/me/recommend`.
 */

const COVERAGE =
  'We have not checked pamidronate for interactions, because our medicine catalogue does not cover this medicine. This is not a "no interactions found" result. Ask a pharmacist to review it with your supplements.';
const KIDNEY =
  'Before each injected bisphosphonate dose, the treatment team must review kidney function, hydration and relevant medicines according to the exact product’s label. Tell them about kidney disease, dehydration and all medicines/supplements before treatment. Do not change the infusion plan yourself.';
const META = { coverageNotice: COVERAGE, medicineNotices: [KIDNEY] };

function jsonRes(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as unknown as Response;
}

async function captureStdout(fn: () => Promise<void>): Promise<string> {
  const lines: string[] = [];
  const orig = process.stdout.write.bind(process.stdout);
  process.stdout.write = ((s: string): boolean => {
    lines.push(String(s));
    return true;
  }) as typeof process.stdout.write;
  try {
    await fn();
  } finally {
    process.stdout.write = orig;
  }
  return lines.join('');
}

const count = (text: string, needle: string): number => text.split(needle).length - 1;

const cloud = {
  stackId: 's1',
  name: 'My Stack',
  supplements: [
    { slug: 'calcium', dosage: null, timing: null, notes: null, brandName: null, position: 0 },
    { slug: 'magnesium', dosage: null, timing: null, notes: null, brandName: null, position: 1 },
  ],
};

let home: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'supstack-notices-'));
  process.env.SUPSTACK_HOME = home;
  process.env.SUPSTACK_TOKEN = 'sct_live_x';
});

afterEach(() => {
  delete process.env.SUPSTACK_HOME;
  delete process.env.SUPSTACK_TOKEN;
  vi.unstubAllGlobals();
  rmSync(home, { recursive: true, force: true });
});

describe('stack pull / push / sync (/me/stack)', () => {
  it.each(['pull', 'push', 'sync'] as const)(
    '%s keeps both notices on the result and prints each once',
    async (action) => {
      addToStack('calcium');
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => jsonRes({ data: cloud, meta: META })),
      );
      const r = await stack.handler({ action });
      expect(r.coverageNotice).toBe(COVERAGE);
      expect(r.medicineNotices).toEqual([KIDNEY]);
      const text = stack.format.text(r);
      expect(count(text, COVERAGE)).toBe(1);
      expect(count(text, KIDNEY)).toBe(1);
      // `--json` and the MCP tool read the same object.
      expect(JSON.stringify(stack.format.json(r))).toContain('medicineNotices');
    },
  );

  it('prints nothing extra when the server sends neither', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonRes({ data: cloud })),
    );
    const r = await stack.handler({ action: 'pull' });
    expect(r.coverageNotice).toBeUndefined();
    expect(r.medicineNotices).toBeUndefined();
    expect(stack.format.text(r)).not.toContain('⚠');
  });
});

describe('track log (/me/track)', () => {
  const body = {
    data: { date: '2026-10-05', status: 'taken', logged: 1, supplements: ['calcium'] },
    meta: { warnings: [{ slug: 'calcium', warnings: ['A flagged line'] }], ...META },
  };

  it('logIntake keeps them, so the MCP tool relays them', async () => {
    const r = await logIntake(
      { supplement: 'calcium' },
      vi.fn().mockResolvedValue(jsonRes(body)) as unknown as typeof fetch,
    );
    expect(r.coverageNotice).toBe(COVERAGE);
    expect(r.medicineNotices).toEqual([KIDNEY]);
  });

  it('the terminal prints the warnings and each notice once', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes(body)));
    const out = await captureStdout(() => runTrackLog('calcium', {}, false));
    expect(out).toContain('A flagged line');
    expect(count(out, COVERAGE)).toBe(1);
    expect(count(out, KIDNEY)).toBe(1);
  });

  it('the MCP track tool returns them', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes(body)));
    const tool = AUTHED_TOOLS.find((t) => t.name === 'supstack_track_log')!;
    const r = (await tool.handler({ supplement: 'calcium', status: 'taken' })) as {
      medicineNotices?: string[];
    };
    expect(r.medicineNotices).toEqual([KIDNEY]);
    expect(tool.description).toMatch(/medicineNotices/);
  });
});

describe('recommend (/me/recommend)', () => {
  it('prints each notice once, above the list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonRes({
          data: { recommendations: [] },
          meta: { goals: [], stack: [], totalRecommendations: 0, ...META },
        }),
      ),
    );
    const out = await captureStdout(() => runRecommend(5, false));
    expect(count(out, COVERAGE)).toBe(1);
    expect(count(out, KIDNEY)).toBe(1);
    expect(AUTHED_TOOLS.find((t) => t.name === 'supstack_recommend')!.description).toMatch(/medicineNotices/);
  });
});

describe('profile (/me/profile)', () => {
  const data = {
    healthConditions: [],
    medications: ['sumatriptan', 'selegiline'],
    primaryGoals: [],
    currentSupplements: [],
  };
  const body = { data, meta: { medicineNotices: [KIDNEY] } };

  it('prints them, and the MCP profile tool returns them', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes(body)));
    expect(count(await captureStdout(() => runProfileShow(false)), KIDNEY)).toBe(1);
    const tool = AUTHED_TOOLS.find((t) => t.name === 'supstack_profile_get')!;
    expect(((await tool.handler({})) as { medicineNotices?: string[] }).medicineNotices).toEqual([KIDNEY]);
    expect(tool.description).toMatch(/medicineNotices/);
  });
});

describe('interactions --medication (/interactions)', () => {
  it('keeps medicineNotices through the zod parse and prints it once for several supplements', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        const slug = new URL(String(url)).searchParams.get('supplement');
        return Promise.resolve(
          jsonRes({
            data: { supplement: { id: slug, name: slug, slug }, drugInteractions: [] },
            meta: { assessmentState: 'clear', medicineNotices: [KIDNEY] },
          }),
        );
      }),
    );
    const r = await interactions.handler({ supplements: ['magnesium', 'zinc'], medication: 'zoledronate' });
    expect(r.mode).toBe('medication');
    if (r.mode !== 'medication') return;
    expect(r.medicineNotices).toEqual([KIDNEY]);
    expect(count(interactions.format.text(r), KIDNEY)).toBe(1);
  });
});

describe('interactions: "not assessed" gives no reason of its own', () => {
  const QUESTION = 'Ask your pharmacist whether you need to check your blood pressure more often.';
  const reply = (data: object, meta?: object) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(jsonRes({ data, ...(meta ? { meta } : {}) }))),
    );
  const NONE = { supplement: { id: 'm', name: 'Moringa', slug: 'moringa' }, drugInteractions: [] };
  const UNASSESSED = { coverage: 'not-covered', assessmentState: 'unassessed' };

  it.each([
    [
      'a medicine we know and do not cover',
      'bisoprolol',
      { coverageNotice: 'We have checked bisoprolol against only some of our interaction data.' },
    ],
    [
      'an unknown word',
      'xyzzyfoo',
      {
        coverageNotice:
          'We have not checked xyzzyfoo for interactions, because our medicine catalogue does not cover this medicine.',
      },
    ],
    ['an open question', 'lisinopril', { medicineNotices: [QUESTION] }],
    ['no notice at all', 'lisinopril', {}],
  ])('%s', async (_name, medication, notices) => {
    reply(NONE, { ...UNASSESSED, ...notices });
    const text = interactions.format.text(
      await interactions.handler({ supplements: ['moringa'], medication }),
    );
    expect(text).toMatch(/Moringa {2}\S*not assessed/);
    expect(text).not.toMatch(/not recognised|not graded|No documented interaction/);
    for (const line of Object.values(notices).flat()) expect(count(text, line as string)).toBe(1);
  });

  it.each([true, false])(
    'a pair prints its notice once (pathway: %s), an older API without one still works',
    async (pathway) => {
      const data = pathway
        ? {
            supplement1: 'losartan',
            supplement2: 'moringa',
            pathwayAnalysis: { type: 'unassessed', reviewStatus: 'unassessed', status: 'Not assessed.' },
          }
        : { supplements: [], supplementInteractions: [] };
      reply(data, { medicineNotices: [QUESTION] });
      const r = await interactions.handler({ supplements: ['losartan', 'moringa'], pathway });
      expect(count(interactions.format.text(r), QUESTION)).toBe(1);
      reply(data);
      const old = await interactions.handler({ supplements: ['losartan', 'moringa'], pathway });
      expect(old).not.toHaveProperty('notices');
      expect(interactions.format.text(old)).not.toContain(QUESTION);
    },
  );
});

describe('interactions --medication: the pair advice from the curated table (item 246, row 10)', () => {
  const reply = (rows: unknown[], assessmentState: string) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonRes({
            data: {
              supplement: { id: 'm', name: 'Magnesium', slug: 'magnesium' },
              drugInteractions: [],
              medicationWarnings: rows,
            },
            meta: { assessmentState },
          }),
        ),
      ),
    );

  it('a pair only the table holds is printed with its grade and advice, and stays in the structured result', async () => {
    const row = {
      description: 'levothyroxine: may reduce absorption',
      reviewState: 'authored',
      reviewStatus: 'graded',
      severity: 'major',
      checkFirst: 'Ask first.',
      recommendation: 'Take 4 hours apart.',
    };
    reply([row], 'graded');
    const r = await interactions.handler({ supplements: ['magnesium'], medication: 'levothyroxine' });
    if (r.mode !== 'medication') throw new Error('mode');
    expect(r.results[0]?.medicationWarnings).toEqual([row]);
    const text = interactions.format.text(r);
    for (const t of ['major', row.checkFirst, row.description, row.recommendation]) expect(text).toContain(t);
    expect(text.indexOf('Ask first.')).toBeLessThan(text.indexOf(row.description));
    expect(text).not.toMatch(/not assessed|No documented interaction/);
  });

  it('a pair the site withholds says so, also where no row has a grade', async () => {
    const row = {
      description: 'simvastatin: may lower the level',
      reviewState: 'ungraded',
      reviewStatus: 'ungraded',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          jsonRes({
            data: {
              supplement: { id: 's', name: 'St. John’s wort', slug: 'st-johns-wort' },
              drugInteractions: [],
              withheld: true,
              medicationWarnings: [row],
            },
            meta: { assessmentState: 'ungraded-only' },
          }),
        ),
      ),
    );
    const r = await interactions.handler({ supplements: ['st-johns-wort'], medication: 'simvastatin' });
    if (r.mode !== 'medication') throw new Error('mode');
    expect(r.results[0]?.withheld).toBe(true);
    expect(interactions.format.text(r)).toContain(
      'SupStack does not recommend this supplement to someone who takes this medicine.',
    );
    reply([row], 'ungraded-only');
    const other = await interactions.handler({ supplements: ['magnesium'], medication: 'simvastatin' });
    expect(interactions.format.text(other)).not.toContain('does not recommend');
  });

  it('a question row prints the question and no grade word', async () => {
    reply(
      [
        {
          description: 'ciprofloxacin: form',
          reviewState: 'ungraded',
          reviewStatus: 'ungraded',
          routeClarification: 'How is it taken?',
        },
      ],
      'ungraded-only',
    );
    const r = await interactions.handler({ supplements: ['magnesium'], medication: 'ciprofloxacin' });
    const text = interactions.format.text(r);
    expect(text).toContain('How is it taken?');
    expect(text).toContain('not graded');
    expect(text).not.toMatch(/major|moderate|critical/);
  });
});
