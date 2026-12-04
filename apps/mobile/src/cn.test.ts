import { expect, it } from 'vitest';
import { cn } from '../lib/utils';

it('keeps a design text size next to a text color', () => {
  const classes = cn(
    'text-base',
    'font-display text-display-lg-mobile text-on-surface',
  );
  expect(classes).toContain('text-display-lg-mobile');
  expect(classes).not.toContain('text-base');
});
