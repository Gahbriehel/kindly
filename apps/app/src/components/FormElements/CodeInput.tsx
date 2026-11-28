"use client";

import { clsx } from "clsx";
import {
  useRef,
  type ClipboardEvent,
  type JSX,
  type KeyboardEvent,
} from "react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  /** Fires once, when the last box is filled. */
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  /** Accessible name for the group, e.g. "Verification code". */
  label: string;
}

const onlyDigits = (text: string) => text.replace(/\D/g, "");

/**
 * One box per digit. Typing advances, Backspace steps back, and a pasted or
 * autofilled code (SMS and password managers fill the first box) is spread
 * across the boxes.
 */
export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled,
  invalid,
  autoFocus,
  label,
}: Props): JSX.Element {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const focusBox = (index: number) => {
    const box = refs.current[Math.max(0, Math.min(index, length - 1))];
    box?.focus();
    box?.select();
  };

  // Replace everything from `start` onward with `digits`.
  const fill = (start: number, digits: string) => {
    const next = (value.slice(0, start) + digits).slice(0, length);
    onChange(next);
    if (next.length === length && next !== value) onComplete?.(next);
    focusBox(Math.min(start + digits.length, length - 1));
  };

  const handleChange = (index: number, raw: string) => {
    const digits = onlyDigits(raw);
    if (!digits) {
      // The box was cleared in place.
      onChange(value.slice(0, index) + value.slice(index + 1));
      return;
    }
    fill(index, digits);
  };

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !value[index] && index > 0) {
      e.preventDefault();
      onChange(value.slice(0, index - 1));
      focusBox(index - 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    const digits = onlyDigits(e.clipboardData.getData("text"));
    if (!digits) return;
    e.preventDefault();
    fill(index, digits);
  };

  return (
    <div role="group" aria-label={label} className="flex justify-center gap-2">
      {Array.from({ length }, (_, index) => (
        <input
          key={index}
          ref={(node) => {
            refs.current[index] = node;
          }}
          value={value[index] ?? ""}
          onChange={(e) => handleChange(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.target.select()}
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && index === 0}
          disabled={disabled}
          aria-label={`${label}, digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          className={clsx(
            "h-12 w-10 rounded-xl border bg-white text-center text-lg font-semibold text-gray-900 outline-none transition-colors sm:h-14 sm:w-12 sm:text-xl",
            "focus:border-theme-primary focus:ring-2 focus:ring-theme-primary/20",
            "disabled:cursor-not-allowed disabled:opacity-60",
            "dark:bg-slate-800 dark:text-slate-100",
            invalid
              ? "border-red-400 dark:border-red-500"
              : "border-gray-200 dark:border-slate-700",
          )}
        />
      ))}
    </div>
  );
}
