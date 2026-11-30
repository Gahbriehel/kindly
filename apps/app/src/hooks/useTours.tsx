"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type JSX,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { driver, type Driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import { useAppDispatch } from "./useAppDispatch";
import { useAppSelector } from "./useAppSelector";
import { recordTour, resetAllTours } from "../services/tours";
import { setTutorialProgress } from "../store/slices/auth";
import {
  SHELL_TOUR,
  TOURS,
  autoStartQueue,
  hasSeenTour,
  onTourEvent,
  resolveTourSteps,
  tourForPath,
  type TourDefinition,
  type TourId,
} from "../helpers/tours";
import type { ITutorialProgress, TourStatus } from "../models/tour";

interface TourContextValue {
  /** Plays the tours in order, regardless of whether they were seen. */
  start: (ids: TourId[]) => void;
  /** Clears saved progress, then replays the app and current page tours. */
  restartAll: () => Promise<void>;
  /** Saves an outcome for an id that has no steps, e.g. the intro offer. */
  record: (id: string, version: number, status: TourStatus) => void;
}

const TourContext = createContext<TourContextValue | null>(null);

export function useTours(): TourContextValue {
  const ctx = useContext(TourContext);
  if (!ctx) throw new Error("useTours must be used inside <TourProvider>");
  return ctx;
}

const targetSelector = (target: string) => `[data-tour="${target}"]`;
const hasTarget = (target: string) =>
  !!document.querySelector(targetSelector(target));
// A modal (welcome, verification, limit warning…) on screen: wait it out.
// driver.js gives its own popover role="dialog", so that one doesn't count.
const modalOpen = () =>
  !!document.querySelector('[role="dialog"]:not(.driver-popover)');

const TOUR_LAYERS = ".driver-overlay, .driver-popover";

/**
 * Hides the tour's overlay and popover while a modal is open, so the form the
 * user opened is usable and a click in it can't close the tour. Driver also
 * listens for the arrow keys and Esc, which must keep working inside inputs.
 */
function syncPause(instance: Driver, paused: boolean) {
  document.querySelectorAll<HTMLElement>(TOUR_LAYERS).forEach((el) => {
    if (paused) el.style.setProperty("display", "none", "important");
    else el.style.removeProperty("display");
  });
  // driver.js blocks pointer events on everything but the highlighted element
  // while this class is on <body>; the modal on top needs them back.
  document.body.classList.toggle("driver-active", !paused);
  instance.setConfig({
    ...instance.getConfig(),
    allowKeyboardControl: !paused,
  });
  // The popover was measured while hidden, so place it again on resume.
  if (!paused) instance.refresh();
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const READY_POLL_MS = 250;
const READY_TIMEOUT_MS = 8000;

/**
 * Runs guided tours. Mount once in the app layout. Tours are per module: each
 * auto-starts the first time its page is opened (see `autoStartQueue`), and
 * any of them can be replayed with `start`.
 */
export function TourProvider({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  const dispatch = useAppDispatch();
  const pathname = usePathname();
  const user = useAppSelector((state) => state.auth.user);
  const welcomeOpen = useAppSelector((state) => state.onboarding.welcomeOpen);

  // Latest user without making callbacks (and the effect) depend on it:
  // saving progress must not cancel the tour that is still running.
  const userRef = useRef(user);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const driverRef = useRef<Driver | null>(null);
  const runRef = useRef(0);
  // `id@version` already auto-started in this page session, so a failed save
  // can't make a tour loop.
  const autoShownRef = useRef(new Set<string>());

  const cancel = useCallback(() => {
    runRef.current += 1;
    // The public destroy() skips onDestroyStarted, so nothing is recorded.
    driverRef.current?.destroy();
    driverRef.current = null;
  }, []);

  const record = useCallback(
    (
      id: string,
      version: number,
      status: TourStatus,
      seenSteps: string[] = [],
    ) => {
      const current = userRef.current?.tutorialProgress ?? {};
      const previous = current[id];
      const keepCompleted =
        previous?.status === "COMPLETED" &&
        previous.version === version &&
        status === "SKIPPED";
      // Local first, so the tour never reappears while the save is in flight.
      const optimistic: ITutorialProgress = {
        ...current,
        [id]: {
          status: keepCompleted ? "COMPLETED" : status,
          version: Math.max(version, previous?.version ?? 0),
          seenSteps: [
            ...new Set([...(previous?.seenSteps ?? []), ...seenSteps]),
          ],
          completedAt: new Date().toISOString(),
        },
      };
      dispatch(setTutorialProgress(optimistic));
      recordTour(id, { status, version, seenSteps })
        .then((res) => dispatch(setTutorialProgress(res.data.tutorialProgress)))
        // Losing a tour save is harmless; the worst case is seeing it again.
        .catch(() => undefined);
    },
    [dispatch],
  );

  /** Resolves with the steps once the page has them on screen, or null. */
  const waitForSteps = useCallback(
    async (tour: TourDefinition, token: number) => {
      const deadline = Date.now() + READY_TIMEOUT_MS;
      let lastCount = -1;
      while (Date.now() < deadline) {
        if (token !== runRef.current) return null;
        const steps = resolveTourSteps(tour, userRef.current, hasTarget);
        // Settled: same non-empty answer twice in a row, and no modal on top.
        if (steps.length && steps.length === lastCount && !modalOpen()) {
          return steps;
        }
        lastCount = steps.length;
        await sleep(READY_POLL_MS);
      }
      return null;
    },
    [],
  );

  const play = useCallback(
    (tour: TourDefinition, steps: ReturnType<typeof resolveTourSteps>) =>
      new Promise<void>((resolve) => {
        const seen = new Set<string>();
        let stopWaiting: (() => void) | null = null;
        let stopPausing: () => void = () => undefined;
        const driveSteps: DriveStep[] = steps.map((step) => ({
          element: targetSelector(step.target),
          onHighlightStarted: () => {
            seen.add(step.id);
            stopWaiting?.();
            stopWaiting = null;
            // Advance once the user has done what the step asked.
            if (step.waitFor) {
              stopWaiting = onTourEvent(step.waitFor, () => {
                stopWaiting?.();
                stopWaiting = null;
                instance.moveNext();
              });
            }
          },
          onDeselected: () => {
            stopWaiting?.();
            stopWaiting = null;
          },
          popover: {
            title: step.title,
            description: step.body,
            ...(step.waitFor ? { nextBtnText: "Skip for now" } : {}),
            side: step.side ?? "bottom",
            align: "start",
          },
        }));
        const instance: Driver = driver({
          steps: driveSteps,
          showProgress: true,
          progressText: "{{current}} of {{total}}",
          nextBtnText: "Next",
          prevBtnText: "Back",
          doneBtnText: "Done",
          popoverClass: "kindly-tour",
          stagePadding: 6,
          stageRadius: 12,
          overlayOpacity: 0.55,
          allowClose: true,
          // Reaching the end counts as completed; closing early as skipped.
          onDestroyStarted: () => {
            const status: TourStatus = instance.isLastStep()
              ? "COMPLETED"
              : "SKIPPED";
            record(tour.id, tour.version, status, [...seen]);
            instance.destroy();
          },
          onDestroyed: () => {
            stopPausing();
            stopWaiting?.();
            stopWaiting = null;
            if (driverRef.current === instance) driverRef.current = null;
            resolve();
          },
        });
        driverRef.current = instance;
        instance.drive();
        let paused = false;
        const pauseTimer = window.setInterval(() => {
          const open = modalOpen();
          if (open === paused && !open) return;
          paused = open;
          syncPause(instance, open);
        }, 100);
        stopPausing = () => window.clearInterval(pauseTimer);
      }),
    [record],
  );

  const runQueue = useCallback(
    async (tours: TourDefinition[], { auto }: { auto: boolean }) => {
      cancel();
      const token = runRef.current;
      for (const tour of tours) {
        if (token !== runRef.current) return;
        if (auto) {
          const key = `${tour.id}@${tour.version}`;
          if (
            autoShownRef.current.has(key) ||
            hasSeenTour(tour, userRef.current?.tutorialProgress)
          ) {
            continue;
          }
        }
        const steps = await waitForSteps(tour, token);
        if (!steps || token !== runRef.current) continue;
        if (auto) autoShownRef.current.add(`${tour.id}@${tour.version}`);
        await play(tour, steps);
      }
    },
    [cancel, play, waitForSteps],
  );

  const start = useCallback(
    (ids: TourId[]) => {
      void runQueue(
        ids.map((id) => TOURS[id]),
        { auto: false },
      );
    },
    [runQueue],
  );

  const restartAll = useCallback(async () => {
    const res = await resetAllTours();
    autoShownRef.current.clear();
    dispatch(setTutorialProgress(res.data.tutorialProgress));
    const here = tourForPath(window.location.pathname);
    start([SHELL_TOUR, ...(here ? [here.id] : [])]);
  }, [dispatch, start]);

  const userId = user?.id;
  const autoStart = user?.tutorialAutoStart === true;
  // Starts the page's tours the first time it is opened, and cancels whatever
  // is running when the user navigates away.
  useEffect(() => {
    if (!userId || !autoStart || welcomeOpen) return;
    const queue = autoStartQueue(pathname, userRef.current);
    if (queue.length) void runQueue(queue, { auto: true });
    return cancel;
  }, [pathname, userId, autoStart, welcomeOpen, runQueue, cancel]);

  // Leaving the page (or logging out) must not leave a tour on screen, even
  // one started by hand.
  useEffect(() => cancel, [pathname, cancel]);

  const value = useMemo<TourContextValue>(
    () => ({
      start,
      restartAll,
      record: (id, version, status) => record(id, version, status),
    }),
    [start, restartAll, record],
  );

  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}
