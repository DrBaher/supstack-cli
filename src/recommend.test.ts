import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { NotLoggedInError } from './cloud-stack';
import { AUTHED_TOOLS } from './mcp-authed';
import { getRecommendations, runRecommend } from './recommend';

function jsonRes(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as unknown as Response;
}

let home: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'supstack-rec-'));
  process.env.SUPSTACK_HOME = home;
  delete process.env.SUPSTACK_TOKEN;
});

afterEach(() => {
  delete process.env.SUPSTACK_HOME;
  delete process.env.SUPSTACK_TOKEN;
  rmSync(home, { recursive: true, force: true });
});

describe('recommend', () => {
  it('requires a token', async () => {
    await expect(getRecommendations(10)).rejects.toBeInstanceOf(NotLoggedInError);
  });

  it('GETs /me/recommend with the Bearer token + limit and returns data', async () => {
    process.env.SUPSTACK_TOKEN = 'sct_live_x';
    const fetchImpl = vi.fn().mockResolvedValue(
      jsonRes({
        data: {
          recommendations: [
            {
              supplement: {
                id: 'magnesium',
                slug: 'magnesium',
                name: 'Magnesium',
                evidence: { score: 8.5 },
                safety: {},
              },
              scores: { composite: 88 },
              goalBreakdown: [
                { goalId: 'deep-sleep', goalName: 'Deep Sleep', relevanceScore: 95, isPrimaryMatch: true },
              ],
              warnings: [],
            },
          ],
        },
        meta: {
          goals: [{ id: 'deep-sleep', name: 'Deep Sleep' }],
          stack: ['glycine'],
          totalRecommendations: 1,
        },
      }),
    );
    const out = await getRecommendations(5, fetchImpl as unknown as typeof fetch);
    expect(out.recommendations[0]?.supplement.name).toBe('Magnesium');
    expect(out.meta.totalRecommendations).toBe(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain('/me/recommend?limit=5');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sct_live_x');
  });
});

describe('the grade of an interaction', () => {
  const interaction = (severity: string, grade?: string) => ({
    type: 'interaction',
    severity,
    ...(grade ? { grade } : {}),
    message: `warfarin: line ${grade ?? 'without a grade'}`,
  });
  const answer = {
    data: {
      recommendations: [
        {
          supplement: {
            id: 'quercetin',
            slug: 'quercetin',
            name: 'Quercetin',
            evidence: { score: 6 },
            safety: {},
          },
          scores: { composite: 70 },
          goalBreakdown: [],
          warnings: [
            interaction('moderate', 'major'),
            interaction('moderate', 'critical'),
            interaction('moderate', 'moderate'),
            interaction('mild', 'minor'),
            interaction('moderate'),
          ],
        },
      ],
    },
    meta: { goals: [], stack: [], totalRecommendations: 1 },
  };

  beforeEach(() => {
    process.env.SUPSTACK_TOKEN = 'sct_live_x';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonRes(answer)));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('is printed when it is major or critical, and only then', async () => {
    const lines: string[] = [];
    vi.spyOn(process.stdout, 'write').mockImplementation((s) => (lines.push(String(s)), true));
    await runRecommend(10, false);
    // eslint-disable-next-line no-control-regex
    const text = lines.join('').replace(/\u001b\[[0-9;]*m/g, '');
    expect(text).toContain('⚠ major: warfarin: line major');
    expect(text).toContain('⚠ critical: warfarin: line critical');
    expect(text).toContain('⚠ warfarin: line moderate');
    expect(text).toContain('⚠ warfarin: line without a grade');
    expect(text).not.toContain('line minor');
  });

  it('reaches the MCP tool unchanged', async () => {
    const result = (await AUTHED_TOOLS.find((t) => t.name === 'supstack_recommend')!.handler({
      limit: 10,
    })) as { recommendations: { warnings: { grade?: string }[] }[] };
    expect(result.recommendations[0]!.warnings.map((w) => w.grade)).toEqual([
      'major',
      'critical',
      'moderate',
      'minor',
      undefined,
    ]);
  });
});
