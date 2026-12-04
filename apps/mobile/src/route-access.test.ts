import { routeAccess } from '../lib/route-access';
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
