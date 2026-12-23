import { expect, it } from 'vitest';
import { legalPageUrl } from '../lib/legal-url';

it('loads the public web page with embed and language', () => {
  expect(legalPageUrl('http://localhost:5173/', 'privacy', 'en')).toBe(
    'http://localhost:5173/privacy?embed=1&lang=en',
  );
});
