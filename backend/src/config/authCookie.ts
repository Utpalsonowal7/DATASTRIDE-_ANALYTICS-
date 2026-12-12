import type { CookieOptions } from 'express';

export const AUTH_COOKIE_NAME = 'jwtToken';

export function authCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  };
}
