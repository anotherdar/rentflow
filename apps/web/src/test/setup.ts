import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import i18n from '@/i18n/index.js';
import { clearSession } from '@/lib/session.js';

afterEach(async () => {
  cleanup();
  clearSession();
  await i18n.changeLanguage('es');
  vi.unstubAllGlobals();
});
