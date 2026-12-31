import { expect, it } from 'vitest';
import {
  isAgencyOffice,
  isAgencySlug,
  isOfficeRole,
  isOwnerPanel,
  slugFromAgencyName,
} from './domain.js';

it('derives a lowercase hyphen slug from an agency name', () => {
  expect(slugFromAgencyName('Acme Rentals')).toBe('acme-rentals');
  expect(isAgencySlug('acme-rentals')).toBe(true);
  expect(isAgencySlug('-acme')).toBe(false);
  expect(isOfficeRole('STAFF')).toBe(true);
  expect(isOfficeRole('CLIENT')).toBe(false);
  expect(isOwnerPanel('OWNER', null)).toBe(true);
  expect(isOwnerPanel('STAFF', null)).toBe(true);
  expect(isOwnerPanel('STAFF', 'agency-1')).toBe(false);
  expect(isAgencyOffice('STAFF', 'agency-1')).toBe(true);
  expect(isAgencyOffice('STAFF', null)).toBe(false);
});
