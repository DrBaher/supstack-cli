import { describe, expect, it, vi } from 'vitest';

import { compare } from './capabilities/compare';
import { exportStack } from './capabilities/export';
import { interactions } from './capabilities/interactions';
import { research } from './capabilities/research';
import { search } from './capabilities/search';
import { withoutConflictingRating } from './check-first';

vi.mock('./storage', async (original) => ({ ...(await original<object>()), readStack: () => ['creatine'] }));

const SENTENCE = 'If you have kidney disease, check with your doctor before taking creatine.';
const rated = { overallRating: 'high', checkFirst: [SENTENCE] };
const entry = {
  slug: 'creatine',
  name: 'Creatine',
  type: 'amino-acid',
  evidence: { score: 9 },
  safety: rated,
};
const winner = { category: 'x', winner: 'creatine' };

/** The API asks a client to show `checkFirst` with the rating or leave the rating out. This one leaves it out, in text and in JSON. */
const reply = (url: string): unknown => {
  const u = new URL(url);
  if (u.pathname.endsWith('/compare'))
    return {
      data: {
        supplements: [entry, { ...entry, slug: 'zinc', name: 'Zinc', safety: { overallRating: 'high' } }],
        comparison: { evidence: winner, safety: winner, totalStudies: winner },
      },
    };
  if (u.pathname.endsWith('/interactions')) {
    return u.searchParams.get('medication')
      ? {
          data: {
            supplement: { id: 'creatine', name: 'Creatine' },
            drugInteractions: [],
            contraindications: [],
            warnings: [],
            overallSafetyRating: 'high',
            checkFirst: [SENTENCE],
          },
          meta: {},
        }
      : {
          data: {
            supplements: [
              { id: 'creatine', name: 'Creatine', safetyRating: 'high', checkFirst: [SENTENCE] },
              { id: 'zinc', name: 'Zinc', safetyRating: 'high' },
            ],
            supplementInteractions: [],
            sharedDrugConcerns: [],
          },
          meta: {},
        };
  }
  if (u.pathname.endsWith('/safety')) return { data: { safety: rated } };
  if (u.pathname.endsWith('/supplements')) return { data: [entry], meta: { total: 1 } };
  return { data: entry };
};

describe('checkFirst replaces the rating word', () => {
  const cases = [
    ['search', search, { type: 'amino-acid', limit: 5 }],
    ['compare', compare, { a: 'creatine', b: 'zinc' }],
    ['research', research, { slug: 'creatine' }],
    ['export', exportStack, { format: 'md' }],
    ['interactions', interactions, { supplements: ['creatine', 'zinc'] }],
  ] as const;

  it.each(cases)('%s', async (_name, capability, input) => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async (url: string | URL) =>
          new Response(JSON.stringify(reply(String(url))), {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    const c = capability as unknown as {
      inputSchema: { parse: (x: unknown) => unknown };
      handler: (x: unknown) => Promise<unknown>;
      format: { text: (x: unknown) => string; json: (x: unknown) => unknown };
    };
    const result = await c.handler(c.inputSchema.parse(input));
    const text = c.format.text(result);
    const json = JSON.stringify(c.format.json(result));
    vi.unstubAllGlobals();
    expect(text).toContain(SENTENCE);
    expect(json).toContain(SENTENCE);
    // Creatine's "high" is gone. Zinc, where it is in the reply, keeps its own.
    const high =
      json.match(/"(?:overallRating|safetyRating|overallSafetyRating|safety)":"high"/g)?.length ?? 0;
    expect(high).toBe(json.includes('"Zinc"') ? 1 : 0);
  });

  it('compare prints the API note when there is no safety winner, never "tied"', () => {
    const note =
      'Not comparable: the rating of one or more supplements conflicts with a warning, see checkFirst';
    const text = (compare as unknown as { format: { text: (x: unknown) => string } }).format.text({
      supplements: [entry],
      comparison: { evidence: winner, safety: { winner: null, note }, totalStudies: winner },
    });
    expect(text).toContain(note);
    expect(text.toLowerCase()).not.toContain('tied');
  });

  it('an entry without checkFirst is untouched', () => {
    const o = { overallRating: 'high' };
    expect(withoutConflictingRating(o)).toBe(o);
  });
});
