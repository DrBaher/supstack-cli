import { z } from 'zod';

import { defineCapability } from '../capability';
import { checkFirstLines, ratingText, withoutConflictingRating } from '../check-first';
import { EVIDENCE_TIER_MIN, evidenceLevelOf } from '../evidence-tiers';
import { apiGet } from '../http';
import { bold, dim, green, yellow } from '../output';

const SuggestResponse = z.object({
  data: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      type: z.string(),
      matchScore: z.number().optional(),
      safetyLabel: z.string().optional(),
      benefitWarning: z.string().optional(),
    }),
  ),
});

const ListResponse = z.object({
  data: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      type: z.string(),
      benefitWarning: z.string().optional(),
      evidence: z
        .object({ score: z.number().nullish(), level: z.string().nullish(), scored: z.boolean().optional() })
        .optional(),
      safety: z
        .object({
          overallRating: z.string().optional(),
          checkFirst: z.array(z.string()).optional(),
          safetyLabel: z.string().optional(),
        })
        .transform(withoutConflictingRating)
        .optional(),
    }),
  ),
  meta: z.object({ total: z.number().optional() }).optional(),
});

export interface SupplementHit {
  slug: string;
  name: string;
  type: string;
  /** `null` for an unscored entry. */
  evidenceScore?: number | null;
  evidenceLevel?: string | null;
  safety?: string;
  /** In place of `safety`, when a warning of the entry conflicts with it. */
  checkFirst?: string[];
  /** The words for a `caution` rating, from the API. */
  safetyLabel?: string;
  /** A safety sentence that belongs with this supplement's benefit (item 975-1). */
  benefitWarning?: string;
  matchScore?: number;
}

const InputSchema = z.object({
  query: z.string().optional(),
  goal: z.string().optional(),
  category: z.string().optional(),
  type: z.string().optional(),
  evidence: z.enum(['emerging', 'moderate', 'strong', 'very-strong']).optional(),
  safety: z.enum(['high', 'moderate', 'caution']).optional(),
  sort: z.enum(['evidence', 'name', 'category']).optional(),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

export const search = defineCapability({
  name: 'search',
  description: 'Search supplements by name, or filter by goal/category/type/evidence/safety',
  inputSchema: InputSchema,
  cli: {
    command: 'search',
    args: '[query]',
    options: [
      { flags: '-g, --goal <goal>', description: 'Filter by goal id (e.g. deep-sleep)' },
      { flags: '-c, --category <category>', description: 'Filter by category' },
      { flags: '-t, --type <type>', description: 'Filter by supplement type' },
      { flags: '-e, --evidence <level>', description: 'Min evidence: emerging|moderate|strong|very-strong' },
      { flags: '-s, --safety <rating>', description: 'Filter by safety: high|moderate|caution' },
      { flags: '--sort <field>', description: 'Sort: evidence|name|category' },
      { flags: '-n, --limit <n>', description: 'Max results (default 10)' },
    ],
  },
  mcp: {
    toolName: 'supstack_search',
    description:
      'Search the SupStack supplement library. Provide a free-text query to find supplements by name, and/or structured filters (goal id, category, supplement type, minimum evidence level, safety rating). Returns a ranked list with slug, name, type, and evidence score.',
  },
  handler: async (input): Promise<SupplementHit[]> => {
    const hasFilters = Boolean(
      input.goal || input.category || input.type || input.evidence || input.safety || input.sort,
    );

    // Free-text query with no structured filters → fuzzy autocomplete endpoint.
    if (input.query && !hasFilters) {
      const res = await apiGet<unknown>('/search/suggest', {
        query: { q: input.query, limit: input.limit },
      });
      return SuggestResponse.parse(res).data.map((d) => ({
        slug: d.slug,
        name: d.name,
        type: d.type,
        matchScore: d.matchScore,
        ...(d.safetyLabel ? { safetyLabel: d.safetyLabel } : {}),
        ...(d.benefitWarning ? { benefitWarning: d.benefitWarning } : {}),
      }));
    }

    // Otherwise → filtered list endpoint.
    const res = await apiGet<unknown>('/supplements', {
      query: {
        q: input.query,
        goal: input.goal,
        category: input.category,
        type: input.type,
        // The lowest score in the requested tier (canonical 8.5 / 7 / 5 / 3).
        // Any value above 0 also excludes unscored entries server-side, which
        // is what "at least Emerging" means: Unscored is the tier below it.
        // `emerging` sends no minimum (owner decision, 2026-09-26): scripts use
        // `--evidence emerging` to mean everything, unscored entries included,
        // which is what it did before the tier fix. The other levels use the
        // canonical tier floors.
        minEvidence:
          input.evidence && input.evidence !== 'emerging' ? EVIDENCE_TIER_MIN[input.evidence] : undefined,
        safety: input.safety,
        sort: input.sort ?? 'evidence',
        pageSize: input.limit,
      },
    });
    return ListResponse.parse(res).data.map((d) => ({
      slug: d.slug,
      name: d.name,
      type: d.type,
      evidenceScore: d.evidence?.scored === false ? null : d.evidence?.score,
      evidenceLevel: d.evidence?.level,
      safety: d.safety?.overallRating,
      ...(d.safety?.checkFirst ? { checkFirst: d.safety.checkFirst } : {}),
      ...(d.safety?.safetyLabel ? { safetyLabel: d.safety.safetyLabel } : {}),
      ...(d.benefitWarning ? { benefitWarning: d.benefitWarning } : {}),
    }));
  },
  format: {
    text: (hits): string => {
      if (hits.length === 0) return dim('No supplements found.');
      return hits
        .map((h) => {
          const meta: string[] = [dim(h.type)];
          if (h.evidenceScore === null) meta.push('evidence not scored');
          else if (h.evidenceScore !== undefined) {
            const s = `${h.evidenceScore}/10`;
            // Colour by canonical tier: Strong and above green, below Moderate yellow.
            const tier = evidenceLevelOf(h.evidenceScore);
            const score =
              tier === 'strong' || tier === 'very-strong' ? green(s) : tier === 'moderate' ? s : yellow(s);
            meta.push(`evidence ${score}${h.evidenceLevel ? ` (${h.evidenceLevel})` : ''}`);
          }
          const rating = ratingText(h.safety, h.safetyLabel);
          if (rating) meta.push(`safety: ${rating}`);
          if (h.matchScore !== undefined) meta.push(dim(`match ${h.matchScore}`));
          return [
            `${bold(h.name)} ${dim(h.slug)}`,
            `  ${meta.join('  ·  ')}`,
            ...(h.benefitWarning ? [`  ⚠ ${h.benefitWarning}`] : []),
            ...checkFirstLines(h.checkFirst),
          ].join('\n');
        })
        .join('\n');
    },
    json: (hits): unknown => hits,
  },
});
