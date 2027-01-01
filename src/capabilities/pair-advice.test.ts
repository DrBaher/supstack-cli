import { afterEach, describe, expect, it, vi } from 'vitest';

import { interactions } from './interactions';

const ADVICE = 'Do not combine. Get emergency medical help now for agitation.';
afterEach(() => vi.unstubAllGlobals());

describe('interactions --pathway', () => {
  it('prints the advice of the pair, and keeps it for MCP', async () => {
    const body = {
      data: {
        supplement1: 'a',
        supplement2: 'b',
        pathwayAnalysis: {
          type: 'conflict',
          score: 10,
          confidence: 80,
          explanation: 'x',
          reviewStatus: 'graded',
          advice: ADVICE,
        },
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ ok: true, status: 200, headers: new Headers(), json: async () => body })),
    );
    const r = await interactions.handler({ supplements: ['a', 'b'], pathway: true });
    expect(JSON.stringify(r)).toContain(ADVICE);
    expect(interactions.format.text(r)).toContain(ADVICE);
  });
});
