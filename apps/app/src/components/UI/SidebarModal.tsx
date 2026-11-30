"use client";

import { useWindowDimension } from "@/src/hooks/useWindowDimension";
import { AnimatePresence, motion } from "framer-motion";
import {
  useEffect,
  useSyncExternalStore,
  type ReactNode,
  type JSX,
} from "react";
import { createPortal } from "react-dom";
import { IoClose } from "react-icons/io5";
import { clsx } from "clsx";

const emptySubscribe = () => () => {};

export interface SidebarModalProps {
  children: ReactNode;
  title: ReactNode;
  display: boolean;
  close: () => void;
  className?: string;
  footer?: ReactNode;
}

export const SidebarModal = ({
  title,
  children,
  display,
  close,
  className,
  footer,
}: SidebarModalProps): JSX.Element | null => {
  const { width = 0 } = useWindowDimension();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    if (display) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [display]);

  // Adjust for the layout container's max-width if needed
  // The layout has max-w-[2400px] and mx-auto
  const layoutOffset = width > 2400 ? (width - 2400) / 2 : 0;

  if (!isMounted) return null;

  return createPortal(
    <AnimatePresence>
      {display && (
        <div className="fixed inset-0 z-[100] flex justify-end overflow-hidden print:hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            className="absolute inset-0 bg-gray-900/60 transition-all"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            style={{ marginRight: layoutOffset }}
            className={clsx(
              "relative z-10 flex h-dvh w-full flex-col bg-white dark:bg-theme-surface sm:max-w-xl",
              "border-l border-gray-100 dark:border-slate-800",
              className,
            )}
          >
            {/* Top brand accent bar */}
            <div className="h-1.5 w-full bg-theme-primary shrink-0" />

            <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-4 dark:border-slate-800 sm:px-6 sm:py-5">
              {typeof title === "string" ? (
                <h2 className="font-manrope text-base font-bold text-gray-900 dark:text-slate-100">
                  {title}
                </h2>
              ) : (
                <div className="min-w-0 flex-1">{title}</div>
              )}
              <button
                onClick={close}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-gray-500 hover:bg-theme-primary/10 hover:text-theme-primary dark:text-slate-400 dark:hover:bg-theme-primary/20 dark:hover:text-theme-primary transition-colors"
                aria-label="Close modal"
              >
                <IoClose size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 custom-scrollbar sm:px-6 sm:py-8">
              {children}
            </div>

            {footer && (
              <div className="!w-full flex shrink-0 flex-col-reverse items-stretch gap-2 border-t border-gray-100 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-theme-surface sm:flex-row sm:items-center sm:justify-end sm:gap-3 sm:px-6 sm:py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
