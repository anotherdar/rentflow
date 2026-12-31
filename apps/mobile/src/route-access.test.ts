import { routeAccess, sessionGate } from '../lib/route-access';
import { expect, it } from 'vitest';

it('sends a signed-out app route to login', () => {
  const access = routeAccess(false);
  expect(access.app).toBe(false);
  expect(access.appRedirect).toBe('/login');
  expect(access.auth).toBe(true);
});

it('sends a signed-in auth route to explore', () => {
  const access = routeAccess(true);
  expect(access.auth).toBe(false);
  expect(access.authRedirect).toBe('/explore');
  expect(access.app).toBe(true);
});

it('lets a client into the app after the profile loads', () => {
  expect(sessionGate(false, undefined, false)).toBe('signed-out');
  expect(sessionGate(true, undefined, true)).toBe('loading');
  expect(sessionGate(true, 'CLIENT', false)).toBe('client');
});

it('blocks an office session', () => {
  expect(sessionGate(true, 'OWNER', false)).toBe('blocked');
  expect(sessionGate(true, 'AGENCY', false)).toBe('blocked');
  expect(sessionGate(true, 'STAFF', false)).toBe('blocked');
});
