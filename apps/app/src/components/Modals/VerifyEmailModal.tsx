"use client";

import { useEffect, useState, type JSX } from "react";
import type { AxiosError } from "axios";
import { FiMail, FiX } from "react-icons/fi";
import { CenterModal } from "@/src/components/UI/CenterModal";
import { BaseButton } from "@/src/components/UI/Buttons";
import { CodeInput } from "@/src/components/FormElements/CodeInput";
import {
  useResendVerificationMutation,
  useVerifyEmailMutation,
} from "@/src/hooks/useAuthQuery";
import {
  CODE_LENGTH,
  DEFAULT_RESEND_SECONDS,
  MAX_CODE_ATTEMPTS,
  getRetryAfterSeconds,
} from "@/src/helpers/verification";
import type { IBaseResponse } from "@/src/models/base";

interface Props {
  display: boolean;
  email: string;
  /** Seconds before "Resend" unlocks, from the response that opened this. */
  initialCooldown?: number;
  submitLabel?: string;
  changeEmailLabel?: string;
  /** X, Esc or backdrop. The account stays unverified. */
  onClose: () => void;
  /** The user made a mistake in the email; send them back to fix it. */
  onChangeEmail: () => void;
}

/**
 * Asks for the 6-digit code emailed at sign-up or login. A correct code
 * signs the user in (see useVerifyEmailMutation), which navigates away.
 */
export function VerifyEmailModal({
  display,
  email,
  initialCooldown = DEFAULT_RESEND_SECONDS,
  submitLabel = "Verify",
  changeEmailLabel = "Change email",
  onClose,
  onChangeEmail,
}: Props): JSX.Element {
  return (
    <CenterModal
      display={display}
      close={onClose}
      maxWidth="max-w-md"
      ariaLabel="Verify your email"
    >
      {/* Mounted only while open, so every opening starts from a clean slate. */}
      <VerifyEmailBody
        email={email}
        initialCooldown={initialCooldown}
        submitLabel={submitLabel}
        changeEmailLabel={changeEmailLabel}
        onClose={onClose}
        onChangeEmail={onChangeEmail}
      />
    </CenterModal>
  );
}

type BodyProps = Pick<
  Props,
  | "email"
  | "initialCooldown"
  | "submitLabel"
  | "changeEmailLabel"
  | "onClose"
  | "onChangeEmail"
>;

function VerifyEmailBody({
  email,
  initialCooldown = DEFAULT_RESEND_SECONDS,
  submitLabel,
  changeEmailLabel,
  onClose,
  onChangeEmail,
}: BodyProps): JSX.Element {
  const verify = useVerifyEmailMutation();
  const resend = useResendVerificationMutation();

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [misses, setMisses] = useState(0);
  const [cooldown, setCooldown] = useState(initialCooldown);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const burned = misses >= MAX_CODE_ATTEMPTS;

  function submit(value: string) {
    if (value.length !== CODE_LENGTH || verify.isPending || burned) return;
    setError(null);
    setNotice(null);
    verify.mutate(
      { email, code: value },
      {
        onError: (err: AxiosError<IBaseResponse>) => {
          setCode("");
          const wait = getRetryAfterSeconds(err);
          if (wait !== null) {
            setError(`Too many attempts. Try again in ${wait} seconds.`);
            return;
          }
          if (err.response?.status === 400) {
            setMisses((n) => n + 1);
            setError("That code is wrong or has expired. Check it and retry.");
            return;
          }
          setError("Couldn't verify your email. Please try again.");
        },
      },
    );
  }

  function handleResend() {
    setError(null);
    setNotice(null);
    resend.mutate(
      { email },
      {
        onSuccess: (response) => {
          setCode("");
          setMisses(0);
          setCooldown(
            response.data?.resendAfterSeconds ?? DEFAULT_RESEND_SECONDS,
          );
          // The backend answers the same whether or not the email exists.
          setNotice("If that email needs verification, we've sent a new code.");
        },
        onError: (err: AxiosError<IBaseResponse>) => {
          const wait = getRetryAfterSeconds(err);
          if (wait !== null) {
            setCooldown(wait);
            return;
          }
          setError("Couldn't send a new code. Please try again.");
        },
      },
    );
  }

  return (
    <div className="relative flex flex-col items-center gap-5 px-6 pb-7 pt-10 text-center sm:px-8">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="absolute right-4 top-4 flex size-9 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
      >
        <FiX className="size-5" />
      </button>
      <span className="flex size-14 items-center justify-center rounded-2xl bg-theme-primary/10 text-theme-primary">
        <FiMail className="size-6" />
      </span>

      <div className="space-y-1.5">
        <h2 className="font-manrope text-xl font-bold text-gray-900 dark:text-slate-100">
          Check your email
        </h2>
        <p className="text-sm text-gray-500 dark:text-slate-400">
          We sent a {CODE_LENGTH}-digit code to{" "}
          <span className="break-all font-semibold text-gray-800 dark:text-slate-200">
            {email}
          </span>
        </p>
      </div>

      <div className="w-full space-y-2">
        <CodeInput
          label="Verification code"
          value={code}
          onChange={setCode}
          onComplete={submit}
          disabled={verify.isPending || burned}
          invalid={!!error}
          autoFocus
        />
        <p
          role={error ? "alert" : "status"}
          className={
            error
              ? "text-sm font-medium text-red-600 dark:text-red-400"
              : "text-sm text-gray-500 dark:text-slate-400"
          }
        >
          {error ?? notice}
          {burned && " Too many attempts? Request a new code."}
        </p>
      </div>

      <BaseButton
        type="button"
        text={submitLabel}
        loading={verify.isPending}
        disabled={code.length !== CODE_LENGTH || burned}
        onClick={() => submit(code)}
        className="w-full !h-12 rounded-xl"
      />

      <p className="text-sm text-gray-500 dark:text-slate-400">
        Didn&apos;t get it? Check spam, or{" "}
        {cooldown > 0 ? (
          <span>resend in {cooldown}s</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resend.isPending}
            className="cursor-pointer font-semibold text-theme-primary hover:underline disabled:opacity-60"
          >
            {resend.isPending ? "sending…" : "resend code"}
          </button>
        )}
        {" · "}
        <button
          type="button"
          onClick={onChangeEmail}
          className="cursor-pointer font-semibold text-theme-primary hover:underline"
        >
          {changeEmailLabel}
        </button>
      </p>
    </div>
  );
}
