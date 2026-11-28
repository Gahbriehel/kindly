import type { AxiosError } from "axios";
import type { IBaseResponse } from "../models/base";

/** `meta.code` the backend sends when login hits an unverified account. */
export const EMAIL_NOT_VERIFIED = "EMAIL_NOT_VERIFIED";

/** Used when the backend doesn't say how long until the next resend. */
export const DEFAULT_RESEND_SECONDS = 60;

export const CODE_LENGTH = 6;

/** Wrong codes the backend allows before it burns the code. */
export const MAX_CODE_ATTEMPTS = 5;

/** The unverified email from a login 403, or null for any other error. */
export function getUnverifiedEmail(
  error: AxiosError<IBaseResponse>,
): string | null {
  const { status, data } = error.response ?? {};
  if (status !== 403 || data?.meta?.code !== EMAIL_NOT_VERIFIED) return null;
  return data.meta.email ?? null;
}

/** Seconds to wait after a 429, or null when this isn't a rate limit. */
export function getRetryAfterSeconds(
  error: AxiosError<IBaseResponse>,
): number | null {
  if (error.response?.status !== 429) return null;
  return error.response.data?.meta?.retryAfterSeconds ?? DEFAULT_RESEND_SECONDS;
}
