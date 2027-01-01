import { yellow } from './output';

/**
 * The API sends `checkFirst` beside a "high" rating that conflicts with a warning of the same supplement, and asks a client to show the two
 * together or leave the rating out. This client leaves the word out, in the terminal, in `--json` and over MCP, and gives the sentences.
 */
type Rated = {
  checkFirst?: string[];
  overallRating?: string;
  safetyRating?: string;
  overallSafetyRating?: string;
};

export function withoutConflictingRating<T extends Rated>(o: T): T {
  if (!o.checkFirst?.length) return o;
  const rest = { ...o };
  delete rest.overallRating;
  delete rest.safetyRating;
  delete rest.overallSafetyRating;
  return rest;
}

/** The words to print for a rating: the API's `safetyLabel` ("Do not use. …"), else the rating itself. An older API sends no label. */
export const ratingText = (rating: string | undefined, label: string | undefined): string | undefined =>
  label ?? rating;

export const checkFirstLines = (sentences: readonly string[] | undefined): string[] =>
  (sentences ?? []).map((s) => `  ${yellow(s)}`);
