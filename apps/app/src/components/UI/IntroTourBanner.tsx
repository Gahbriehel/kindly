"use client";

import type { JSX } from "react";
import { FiPlayCircle, FiX } from "react-icons/fi";
import { useAppSelector } from "@/src/hooks/useAppSelector";
import { useTours } from "@/src/hooks/useTours";
import { BaseButton } from "@/src/components/UI/Buttons";
import { INTRO_OFFER_ID } from "@/src/helpers/tours";

/**
 * Offers the tour to accounts that predate it (the backend leaves their
 * `tutorialAutoStart` off, so nothing starts by itself). Either answer is
 * saved, so it is only ever asked once.
 */
export function IntroTourBanner(): JSX.Element | null {
  const user = useAppSelector((state) => state.auth.user);
  const { start, record } = useTours();

  const offered =
    user?.tutorialAutoStart === false &&
    !!user.tutorialProgress &&
    !user.tutorialProgress[INTRO_OFFER_ID];
  if (!offered) return null;

  return (
    <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-theme-primary/20 bg-theme-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <FiPlayCircle className="mt-0.5 size-5 shrink-0 text-theme-primary" />
        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
            New: take a quick tour
          </p>
          <p className="text-xs text-gray-600 dark:text-slate-400">
            See how the menu and dashboard work. Every page also has a ? button
            to replay its own tour.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <BaseButton
          type="button"
          text="Take the tour"
          className="h-10 rounded-xl px-4"
          onClick={() => {
            record(INTRO_OFFER_ID, 1, "COMPLETED");
            start(["topnav", "dashboard"]);
          }}
        />
        <button
          type="button"
          aria-label="Dismiss"
          title="Dismiss"
          onClick={() => record(INTRO_OFFER_ID, 1, "SKIPPED")}
          className="flex size-10 cursor-pointer items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <FiX className="size-5" />
        </button>
      </div>
    </div>
  );
}
