"use client";

import type { JSX } from "react";
import Link from "next/link";
import { Switch } from "@headlessui/react";
import { clsx } from "clsx";
import { ClipLoader } from "react-spinners";
import {
  useNotificationSettingsQuery,
  useUpdateNotificationSettings,
} from "@/src/hooks/useNotificationSettingsQuery";
import { useSubscription } from "@/src/hooks/useSubscription";
import { usePermissions } from "@/src/hooks/usePermissions";
import { customToast } from "@/src/helpers/customToast";
import { BIRTHDAY_TEMPLATE_HREF } from "@/src/helpers/birthdayEmail";

const LABEL = "Send birthday emails to clients automatically";
const OWNER_ONLY_REASON = "Only the business owner can change this";

export function NotificationsForm(): JSX.Element {
  const { writeLockReason } = useSubscription();
  const { isOwner } = usePermissions();
  const { data, isLoading, isError } = useNotificationSettingsQuery();
  const mutation = useUpdateNotificationSettings();

  const enabled = data?.settings?.birthdayEmailsEnabled;
  const lockReason = !isOwner ? OWNER_ONLY_REASON : writeLockReason;

  function toggle(next: boolean) {
    mutation.mutate(
      { birthdayEmailsEnabled: next },
      {
        onSuccess: () =>
          customToast.success(
            next ? "Birthday emails turned on" : "Birthday emails turned off",
          ),
      },
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-gray-100/80 bg-white/50 backdrop-blur-xl p-8 ring-1 ring-gray-900/5 dark:border-slate-700/50 dark:bg-slate-800/50 dark:ring-slate-100/10">
        <div className="mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
            Notifications & Alerts
          </h2>
          <p className="text-sm text-gray-500 dark:text-slate-400 mt-1">
            Choose which automatic messages Kindly sends to your clients
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-800/80 p-6 border border-gray-100 dark:border-slate-700/50">
          {isLoading ? (
            <ClipLoader size={18} color="currentColor" />
          ) : isError || enabled === undefined ? (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Birthday email settings are not available right now.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-4">
                <span
                  id="birthday-emails-label"
                  className="text-sm font-semibold text-gray-600 dark:text-slate-300"
                >
                  {LABEL}
                </span>
                <Switch
                  checked={enabled}
                  onChange={toggle}
                  disabled={!!lockReason || mutation.isPending}
                  title={lockReason}
                  aria-labelledby="birthday-emails-label"
                  className={clsx(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-gray-400 dark:border-slate-600 transition disabled:cursor-not-allowed disabled:opacity-50",
                    enabled
                      ? "bg-theme-primary"
                      : "bg-gray-200 dark:bg-slate-700",
                  )}
                >
                  <span
                    className={clsx(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition",
                      enabled ? "translate-x-6" : "translate-x-1",
                    )}
                  />
                </Switch>
              </div>
              <p className="text-sm text-gray-500 dark:text-slate-400">
                When on, clients get an email on their birthday using your
                Birthday template. If you haven&apos;t customised it, we send a
                simple &lsquo;Happy birthday&rsquo; message.
              </p>
              {!enabled && (
                <p className="text-sm text-amber-600 dark:text-amber-400">
                  Birthday emails are off. Clients won&apos;t be emailed on
                  their birthday.
                </p>
              )}
              {!isOwner && (
                <p className="text-xs text-gray-400 dark:text-slate-500">
                  {OWNER_ONLY_REASON}
                </p>
              )}
              <Link
                href={BIRTHDAY_TEMPLATE_HREF}
                className="inline-block text-sm font-semibold text-theme-primary hover:underline"
              >
                Edit birthday message
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
