import { describe, expect, it } from 'vitest';

import { callerNoticeLines } from './cloud-stack.js';
import { patchFromOptions } from './profile.js';

describe('CLI profile lists and notices', () => {
  it('a class label with commas in brackets stays one medicine', () => {
    const { patch } = patchFromOptions({ medications: 'Blood thinners (warfarin, apixaban), metformin' });
    expect(patch.medications).toEqual(['Blood thinners (warfarin, apixaban)', 'metformin']);
  });

  it('conditions nothing checks are named with the note', () => {
    expect(
      callerNoticeLines({
        unrecognisedConditions: ['xyz syndrome'],
        unrecognisedConditionsNote: 'Nothing checks this.',
      }),
    ).toEqual(['xyz syndrome. Nothing checks this.']);
    expect(callerNoticeLines({})).toEqual([]);
  });
});
