import { expect, it } from 'vitest';
import { workspaceScope } from './index.js';

it('uses the rentflow package scope', () => {
  expect(workspaceScope).toBe('@rentflow');
});
