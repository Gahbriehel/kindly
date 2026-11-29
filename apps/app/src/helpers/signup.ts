import type { AxiosError } from "axios";
import type { IBaseResponse } from "../models/base";

export const STAFF_INVITE_EMAIL_MUST_DIFFER = "STAFF_INVITE_EMAIL_MUST_DIFFER";
export const STAFF_INVITATION_ALREADY_PENDING =
  "STAFF_INVITATION_ALREADY_PENDING";
export const STAFF_INVITE_EMAIL_ALREADY_REGISTERED =
  "STAFF_INVITE_EMAIL_ALREADY_REGISTERED";
export const USER_ALREADY_BELONGS_TO_BUSINESS =
  "USER_ALREADY_BELONGS_TO_BUSINESS";

/**
 * Sign-up failures the form reports inline, so the
 * axios interceptor and the mutation's onError must not toast on top.
 */
const INLINE_SIGNUP_CODES = [
  STAFF_INVITE_EMAIL_MUST_DIFFER,
  STAFF_INVITATION_ALREADY_PENDING,
  STAFF_INVITE_EMAIL_ALREADY_REGISTERED,
  USER_ALREADY_BELONGS_TO_BUSINESS,
];

/** The backend's machine-readable error code; match on this, never the message. */
export function getErrorCode(
  error: AxiosError<IBaseResponse>,
): string | undefined {
  const data = error.response?.data as
    | (IBaseResponse & { code?: string })
    | undefined;
  return data?.meta?.code ?? data?.code;
}

export function isInlineSignupCode(code: string | undefined): boolean {
  return !!code && INLINE_SIGNUP_CODES.includes(code);
}

/** Emails compare case-insensitively; the server lowercases them. */
export const sameEmail = (a?: string | null, b?: string | null) =>
  !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
