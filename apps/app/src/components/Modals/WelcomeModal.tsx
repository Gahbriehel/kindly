"use client";

import type { JSX } from "react";
import { FiCheck } from "react-icons/fi";
import { CenterModal } from "@/src/components/UI/CenterModal";
import { BaseButton } from "@/src/components/UI/Buttons";
import { useAppDispatch } from "@/src/hooks/useAppDispatch";
import { useAppSelector } from "@/src/hooks/useAppSelector";
import { closeWelcome } from "@/src/store/slices/onboarding";

/**
 * Shown once on the dashboard right after a new owner verifies their email.
 * Mounted in the app layout; opened by useVerifyEmailMutation.
 */
export function WelcomeModal(): JSX.Element {
  const dispatch = useAppDispatch();
  const open = useAppSelector((state) => state.onboarding.welcomeOpen);
  const firstName = useAppSelector((state) => state.auth.user?.firstName);
  const invitedEmail = useAppSelector((state) => state.onboarding.invitedEmail);
  const close = () => dispatch(closeWelcome());

  return (
    <CenterModal
      display={open}
      close={close}
      maxWidth="max-w-sm"
      ariaLabel="Email verified"
    >
      <div className="flex flex-col items-center gap-5 px-6 pb-7 pt-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
          <FiCheck className="size-7" />
        </span>
        <div className="space-y-1.5">
          <h2 className="font-manrope text-xl font-bold text-gray-900 dark:text-slate-100">
            Email verified
          </h2>
          <p className="text-sm text-gray-500 dark:text-slate-400">
            Welcome to Kindly{firstName ? `, ${firstName}` : ""}. Your account
            is ready.
          </p>
          {invitedEmail && (
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Invitation to{" "}
              <span className="font-semibold text-gray-700 dark:text-slate-200">
                {invitedEmail}
              </span>{" "}
              queued.
            </p>
          )}
        </div>
        <BaseButton
          type="button"
          text="Get started"
          onClick={close}
          className="w-full !h-12 rounded-xl"
        />
      </div>
    </CenterModal>
  );
}
