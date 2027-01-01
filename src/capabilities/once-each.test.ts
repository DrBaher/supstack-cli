import { describe, expect, it } from 'vitest';

import { onceEach, withoutSaidCritical } from './interactions';

describe('a text in both fields of one warning is shown once', () => {
  it('drops the repeat and nothing else', () => {
    const both = { description: 'Genvoya: Take it with food.', recommendation: 'Take it with food.' };
    const two = { description: 'Lowers levels.', recommendation: 'Take it with food.' };
    expect(onceEach({ medicationWarnings: [both, two] })).toEqual({
      medicationWarnings: [{ description: both.description }, two],
    });
  });
});

describe('a row a critical warning already says is not printed above it with a lower grade', () => {
  const row = { description: 'Do not use A with your implant. Get advice today.', severity: 'severe' };
  const critical = {
    description: 'Nexplanon: Do not use A with your implant.',
    recommendation: 'Get advice today.',
    severity: 'critical',
  };
  it('drops exactly that row', () => {
    const other = { description: 'Get advice today.', severity: 'moderate' };
    expect(withoutSaidCritical([row, other], [critical])).toEqual([other]);
  });
  it('keeps every row beside a warning that is not critical, or says something else, or is missing', () => {
    expect(withoutSaidCritical([row], [{ ...critical, severity: 'major' }])).toEqual([row]);
    expect(withoutSaidCritical([row], [{ ...critical, recommendation: 'Other.' }])).toEqual([row]);
    expect(withoutSaidCritical([row], undefined)).toEqual([row]);
  });
});
