import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stack } from './capabilities/stack';
import { addToStack } from './storage';

/** `pull`, `push` and `sync` write what the cloud read returned, so a read that did not clearly succeed must end the action. */
describe('a cloud read that did not clearly succeed writes nothing', () => {
  let home: string;
  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'supstack-shape-'));
    process.env.SUPSTACK_HOME = home;
    process.env.SUPSTACK_TOKEN = 'sct_live_x';
  });
  afterEach(() => {
    delete process.env.SUPSTACK_HOME;
    delete process.env.SUPSTACK_TOKEN;
    vi.unstubAllGlobals();
    rmSync(home, { recursive: true, force: true });
  });

  const answers: [string, number, string][] = [
    ['503', 503, '{"error":"unavailable","message":"Temporarily unavailable."}'],
    ['200 with no data', 200, '{}'],
    ['200 that is not JSON', 200, '<html>'],
  ];
  for (const [name, status, body] of answers) {
    for (const action of ['pull', 'push', 'sync'] as const) {
      it(`${action}, ${name}`, async () => {
        addToStack('magnesium');
        const methods: string[] = [];
        vi.stubGlobal(
          'fetch',
          vi.fn(
            async (_url: string, init?: RequestInit) => (
              methods.push(init?.method ?? 'GET'),
              new Response(body, { status })
            ),
          ),
        );
        await expect(stack.handler({ action })).rejects.toThrow();
        expect(methods).toEqual(['GET']);
      });
    }
  }
});
