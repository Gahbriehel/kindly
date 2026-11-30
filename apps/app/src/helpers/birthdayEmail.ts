import type { IBirthdayEmail } from "../models/client";
import type { ITemplate } from "../models/template";

export type BirthdayEmailState =
  | "OFF"
  | "NO_EMAIL"
  | "SENT"
  | "SENDING"
  | "FAILED"
  | "WILL_SEND";

export const BIRTHDAY_EMAIL_LABELS: Record<BirthdayEmailState, string> = {
  OFF: "Birthday emails are off",
  NO_EMAIL: "No email on file",
  SENT: "Birthday email sent",
  SENDING: "Sending…",
  FAILED: "Failed to send",
  WILL_SEND: "Birthday email will be sent",
};

/**
 * `enabled` is undefined while the setting is unknown (older backend or still
 * loading); it is then treated as on so no false "off" message appears.
 */
export function getBirthdayEmailState({
  enabled,
  email,
  birthdayEmail,
  now = new Date(),
}: {
  enabled?: boolean;
  email?: string | null;
  birthdayEmail?: IBirthdayEmail | null;
  now?: Date;
}): BirthdayEmailState {
  if (enabled === false) return "OFF";
  if (!email?.trim()) return "NO_EMAIL";
  if (birthdayEmail && birthdayEmail.year === now.getFullYear()) {
    switch (birthdayEmail.status) {
      case "SENT":
        return "SENT";
      case "FAILED":
        return "FAILED";
      case "CANCELLED":
        return "WILL_SEND";
      default:
        return "SENDING";
    }
  }
  return "WILL_SEND";
}

export function findBirthdayTemplate(
  templates: ITemplate[] | undefined,
): ITemplate | null {
  const candidates =
    templates?.filter(
      (t) =>
        t.category?.name?.toLowerCase() === "birthday" &&
        t.type?.toUpperCase() === "EMAIL",
    ) ?? [];
  // Other templates can share the Birthday category (e.g. a wedding one),
  // so prefer the one actually titled as a birthday template.
  return (
    candidates.find((t) => t.title?.toLowerCase().includes("birthday")) ??
    candidates[0] ??
    null
  );
}

export const BIRTHDAY_TEMPLATE_PRESET = {
  title: "Happy Birthday 🎂",
  message: "Happy birthday, {{firstName}}! 🎉",
};

export const BIRTHDAY_TEMPLATE_HREF = "/templates?birthday=1";
