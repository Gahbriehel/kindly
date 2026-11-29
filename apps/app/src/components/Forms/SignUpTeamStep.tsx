"use client";

import { useState, type JSX } from "react";
import { Controller, type Control } from "react-hook-form";
import { FiChevronDown, FiTrash2, FiUsers } from "react-icons/fi";
import { Input } from "@/src/components/FormElements/Input";
import { PermissionEditor } from "@/src/components/Forms/PermissionEditor";
import {
  PERMISSION_PRESETS,
  matchPreset,
  withRequired,
} from "@/src/helpers/permissions";
import type { Permission } from "@/src/models/permission";
import { cn } from "@/src/lib/utils";

export interface TeamFormValues {
  staffFirstName: string;
  staffLastName: string;
  staffEmail: string;
  staffPermissions: Permission[];
}

/** New invitees start read-only; the owner can widen this later under Staff. */
export const DEFAULT_STAFF_PERMISSIONS: Permission[] =
  PERMISSION_PRESETS.find((p) => p.id === "view-only")?.permissions ?? [];

interface Props {
  control: Control<TeamFormValues>;
  /** True once any teammate field is filled in. */
  hasInput: boolean;
  onClear: () => void;
}

export function SignUpTeamStep({
  control,
  hasInput,
  onClear,
}: Props): JSX.Element {
  const [accessOpen, setAccessOpen] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-xl bg-gray-100 dark:bg-slate-800/90 px-4 py-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-700 text-theme-primary">
          <FiUsers className="size-4" />
        </span>
        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300">
          Invite one teammate now. They get their own login and can be assigned
          clients. Need more people? Once you&apos;re signed up, add as many as
          you like from the Staff page.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 dark:border-slate-700 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Teammate (optional)
          </span>
          <button
            type="button"
            onClick={onClear}
            disabled={!hasInput}
            title={hasInput ? "Clear teammate" : "Nothing to clear yet"}
            aria-label="Clear teammate"
            className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-red-500 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-gray-400 cursor-pointer"
          >
            <FiTrash2 className="size-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Controller
            name="staffFirstName"
            control={control}
            render={({ field, fieldState }) => (
              <Input
                {...field}
                label="First name"
                placeholder="Sarah"
                type="text"
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            name="staffLastName"
            control={control}
            render={({ field, fieldState }) => (
              <Input
                {...field}
                label="Last name"
                placeholder="Johnson"
                type="text"
                error={fieldState.error?.message}
              />
            )}
          />
        </div>

        <Controller
          name="staffEmail"
          control={control}
          render={({ field, fieldState }) => (
            <Input
              {...field}
              label="Email"
              placeholder="sarah@example.com"
              type="email"
              error={fieldState.error?.message}
            />
          )}
        />

        <Controller
          name="staffPermissions"
          control={control}
          render={({ field }) => {
            const preset = matchPreset(withRequired(field.value));
            return (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setAccessOpen((o) => !o)}
                  aria-expanded={accessOpen}
                  className="flex w-full items-center justify-between text-left text-sm cursor-pointer"
                >
                  <span className="text-gray-500 dark:text-slate-400">
                    Access:{" "}
                    <span className="font-semibold text-gray-800 dark:text-slate-200">
                      {preset?.label ?? "Custom"}
                    </span>
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-theme-primary">
                    Customize
                    <FiChevronDown
                      className={cn(
                        "size-4 transition-transform",
                        accessOpen && "rotate-180",
                      )}
                    />
                  </span>
                </button>
                {accessOpen && (
                  <PermissionEditor
                    selected={field.value}
                    onChange={field.onChange}
                  />
                )}
              </div>
            );
          }}
        />
      </div>
    </div>
  );
}
