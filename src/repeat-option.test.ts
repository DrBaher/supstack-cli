import { Command } from 'commander';
import { describe, expect, it } from 'vitest';

import { optionFor } from './repeat-option';

const parse = (flags: string, argv: string[]) => {
  const command = new Command()
    .exitOverride()
    .configureOutput({ writeErr: () => {} })
    .addOption(optionFor(flags, 'x'));
  command.parse(argv, { from: 'user' });
  return command.opts();
};

describe('a repeated safety flag loses no value', () => {
  it('joins a list flag', () => {
    expect(
      parse('--medications <list>', ['--medications', 'warfarin', '--medications', 'sertraline']).medications,
    ).toBe('warfarin,sertraline');
  });

  it('refuses a second medicine on a one-value flag', () => {
    expect(() => parse('-m, --medication <drug>', ['-m', 'warfarin', '-m', 'sertraline'])).toThrow(
      /warfarin.*sertraline/,
    );
  });

  it('takes the same value twice', () => {
    expect(parse('-m, --medication <drug>', ['-m', 'warfarin', '-m', 'warfarin']).medication).toBe(
      'warfarin',
    );
  });
});
