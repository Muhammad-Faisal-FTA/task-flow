// lib/jwt.ts

import jwt, { SignOptions, JsonWebTokenError, TokenExpiredError } from "jsonwebtoken";
import {
  AccessTokenPayload,
  RefreshTokenPayload,
} from "@/types/auth";

// ─── Secrets ──────────────────────────────────────────────────────────────────
function getJwtSecrets(): { access: string; refresh: string } {
  const access = process.env.JWT_ACCESS_SECRET;
  const refresh = process.env.JWT_REFRESH_SECRET;
  if (!access || !refresh) {
    throw new Error("Missing JWT_ACCESS_SECRET or JWT_REFRESH_SECRET");
  }
  return { access, refresh };
}

// ─── Token expiry constants ───────────────────────────────────────────────────
export const TOKEN_EXPIRY = {
  ACCESS:        "15m",   // Short-lived — FR-01 security requirement
  REFRESH:       "7d",    // Long-lived — stored in httpOnly cookie
} as const;

// ─── Result type — no throwing on verify, caller decides ─────────────────────
type TokenResult<T> =
  | { success: true;  payload: T }
  | { success: false; error: "expired" | "invalid" };

// ─── Access Token ─────────────────────────────────────────────────────────────
export function signAccessToken(
  payload: Omit<AccessTokenPayload, "type">
): string {
  const { access } = getJwtSecrets();
  return jwt.sign(
    { ...payload, type: "access" } satisfies AccessTokenPayload,
    access,
    { expiresIn: TOKEN_EXPIRY.ACCESS } as SignOptions
  );
}

export function verifyAccessToken(
  token: string
): TokenResult<AccessTokenPayload> {
  try {
    const { access } = getJwtSecrets();
    const payload = jwt.verify(token, access) as AccessTokenPayload;
    if (payload.type !== "access") return { success: false, error: "invalid" };
    return { success: true, payload };
  } catch (err) {
    if (err instanceof TokenExpiredError) return { success: false, error: "expired" };
    return { success: false, error: "invalid" };
  }
}

// ─── Refresh Token ────────────────────────────────────────────────────────────
export function signRefreshToken(
  payload: Omit<RefreshTokenPayload, "type">
): string {
  const { refresh } = getJwtSecrets();
  return jwt.sign(
    { ...payload, type: "refresh" } satisfies RefreshTokenPayload,
    refresh,
    { expiresIn: TOKEN_EXPIRY.REFRESH } as SignOptions
  );
}

export function verifyRefreshToken(
  token: string
): TokenResult<RefreshTokenPayload> {
  try {
    const { refresh } = getJwtSecrets();
    const payload = jwt.verify(token, refresh) as RefreshTokenPayload;
    if (payload.type !== "refresh") return { success: false, error: "invalid" };
    return { success: true, payload };
  } catch (err) {
    if (err instanceof TokenExpiredError) return { success: false, error: "expired" };
    return { success: false, error: "invalid" };
  }
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────
// Refresh token lives in httpOnly cookie — never accessible to JS
export const REFRESH_COOKIE_NAME = "tf_refresh_token";

export const refreshCookieOptions = {
  httpOnly: true,                                      // Not accessible via JS
  secure: process.env.NODE_ENV === "production",       // HTTPS only in prod
  sameSite: "lax" as const,                           // CSRF protection
  maxAge: 7 * 24 * 60 * 60,                           // 7 days in seconds
  path: "/api/auth",                                   // Only sent to auth routes
} as const;
