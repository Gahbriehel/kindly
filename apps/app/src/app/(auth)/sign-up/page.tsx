"use client";

import * as yup from "yup";
import { useForm, useWatch, Controller } from "react-hook-form";
import Link from "next/link";
import { Input } from "../../../components/FormElements/Input";
import { Select, ISelect } from "../../../components/FormElements/Select";
import { useMemo, useState } from "react";
import { AuthLayout } from "../../../components/UI/AuthLayout";
import { yupResolver } from "@hookform/resolvers/yup";
import { ISignUpPayload } from "../../../models/auth";
import {
  FALLBACK_COUNTRIES,
  FALLBACK_INDUSTRIES,
} from "../../../models/locations";
import { CLIENT_COUNT_OPTIONS } from "../../../models/business";
import { useSignupMutation } from "../../../hooks/useAuthQuery";
import { VerifyEmailModal } from "../../../components/Modals/VerifyEmailModal";
import {
  useCountriesQuery,
  useIndustriesQuery,
} from "../../../hooks/useLocationQuery";
import { RiArrowRightLine } from "react-icons/ri";
import type { Control } from "react-hook-form";
import type { AxiosError } from "axios";
import {
  SignUpTeamStep,
  DEFAULT_STAFF_PERMISSIONS,
  type TeamFormValues,
} from "../../../components/Forms/SignUpTeamStep";
import { withRequired } from "../../../helpers/permissions";
import {
  getErrorCode,
  sameEmail,
  STAFF_INVITE_EMAIL_MUST_DIFFER,
  STAFF_INVITATION_ALREADY_PENDING,
  STAFF_INVITE_EMAIL_ALREADY_REGISTERED,
  USER_ALREADY_BELONGS_TO_BUSINESS,
} from "../../../helpers/signup";
import { customToast } from "../../../helpers/customToast";
import { useAppDispatch } from "../../../hooks/useAppDispatch";
import { setInvitedEmail } from "../../../store/slices/onboarding";
import type { IBaseResponse } from "../../../models/base";
import { cn } from "@/src/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STEPS = ["Your account", "Your business", "Your team"] as const;
const TEAM_FIELDS = [
  "staffFirstName",
  "staffLastName",
  "staffEmail",
  "staffPermissions",
] as const;

/** The teammate is optional: a fully blank row means "no invite". */
const teamHasInput = (v: {
  staffFirstName?: string;
  staffLastName?: string;
  staffEmail?: string;
}) =>
  !!(
    v.staffFirstName?.trim() ||
    v.staffLastName?.trim() ||
    v.staffEmail?.trim()
  );

interface SignUpFormValues extends TeamFormValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  agreeToTerms: boolean;

  // Step 2: Your business
  businessName: string;
  address: string;
  country: ISelect;
  industry: ISelect;
  estimatedClientCount: ISelect;
}

export default function RegisterPage() {
  const signupMutation = useSignupMutation();
  const dispatch = useAppDispatch();
  const countriesQuery = useCountriesQuery();
  const industriesQuery = useIndustriesQuery();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  // Set once sign-up succeeds; the owner has no session until they verify.
  const [pendingVerification, setPendingVerification] = useState<{
    email: string;
    cooldown: number;
  } | null>(null);
  const [showPassword, setShowPassword] = useState<"password" | "text">(
    "password",
  );

  const countryOptions: ISelect[] = useMemo(() => {
    const list = countriesQuery.data?.data?.countries?.length
      ? countriesQuery.data.data.countries
      : FALLBACK_COUNTRIES;

    return list.map((c) => ({
      value: { _id: c.name, ...c },
      label: c.name,
    }));
  }, [countriesQuery.data]);

  const industryOptions: ISelect[] = useMemo(() => {
    const list = industriesQuery.data?.data?.industries?.length
      ? industriesQuery.data.data.industries
      : FALLBACK_INDUSTRIES;

    return list.map((ind) => ({
      value: { _id: ind.name, ...ind },
      label: ind.name,
    }));
  }, [industriesQuery.data]);

  const clientCountOptions: ISelect[] = useMemo(
    () =>
      CLIENT_COUNT_OPTIONS.map((opt) => ({
        value: { _id: opt.value },
        label: opt.label,
      })),
    [],
  );

  const schema = yup.object({
    // Step 1 validation
    firstName: yup.string().required("Enter First name"),
    lastName: yup.string().required("Enter Last name"),
    email: yup.string().email("Invalid email").required("Enter Email"),
    password: yup
      .string()
      .min(8, "Password must be at least 8 characters")
      .required("Enter Password"),
    agreeToTerms: yup
      .boolean()
      .oneOf([true], "You must agree to the terms and privacy policy")
      .required("You must agree to the terms and privacy policy"),

    // Step 2 validation
    businessName: yup.string().required("Enter Business name"),
    address: yup.string().required("Enter Address"),
    country: yup
      .object({
        label: yup.string().required("Select Country"),
      })
      .required("Select Country"),
    industry: yup
      .object({
        label: yup.string().required("Select Industry"),
      })
      .required("Select Industry"),
    estimatedClientCount: yup
      .object({
        label: yup.string().required("Select client count"),
      })
      .required("Select client count"),

    // Step 3 validation: only enforced once a teammate field is filled in.
    staffFirstName: yup
      .string()
      .test(
        "required",
        "Enter first name",
        (v, ctx) => !teamHasInput(ctx.parent) || !!v?.trim(),
      )
      .test(
        "length",
        "Use 2 to 50 characters",
        (v) => !v?.trim() || (v.trim().length >= 2 && v.trim().length <= 50),
      ),
    staffLastName: yup
      .string()
      .test(
        "required",
        "Enter last name",
        (v, ctx) => !teamHasInput(ctx.parent) || !!v?.trim(),
      )
      .test(
        "length",
        "Use 2 to 50 characters",
        (v) => !v?.trim() || (v.trim().length >= 2 && v.trim().length <= 50),
      ),
    staffEmail: yup
      .string()
      .test(
        "required",
        "Enter email",
        (v, ctx) => !teamHasInput(ctx.parent) || !!v?.trim(),
      )
      .test(
        "format",
        "Invalid email",
        (v) => !v?.trim() || EMAIL_PATTERN.test(v.trim()),
      )
      .test(
        "differs",
        "Use a different email from your own",
        (v, ctx) => !v?.trim() || !sameEmail(v, ctx.parent.email),
      ),
    staffPermissions: yup.array().of(yup.string().required()).default([]),
  });

  const {
    control,
    trigger,
    getValues,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<SignUpFormValues>({
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      agreeToTerms: false,
      businessName: "",
      address: "",
      country: {
        value: { _id: "", phoneCode: "" },
        label: "",
      },
      industry: {
        value: { _id: "Events" },
        label: "Events",
      },
      estimatedClientCount: {
        value: { _id: "5" },
        label: "1 - 5 clients",
      },
      staffFirstName: "",
      staffLastName: "",
      staffEmail: "",
      staffPermissions: DEFAULT_STAFF_PERMISSIONS,
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: yupResolver(schema) as any,
    mode: "onTouched",
  });

  const [staffFirstName, staffLastName, staffEmail] = useWatch({
    control,
    name: ["staffFirstName", "staffLastName", "staffEmail"],
  });
  const teamFilled = teamHasInput({
    staffFirstName,
    staffLastName,
    staffEmail,
  });

  const clearTeam = () => {
    setValue("staffFirstName", "");
    setValue("staffLastName", "");
    setValue("staffEmail", "");
    setValue("staffPermissions", DEFAULT_STAFF_PERMISSIONS);
    clearErrors([...TEAM_FIELDS]);
  };

  // Map the backend's staff-invite errors onto the form. Nothing was created
  // on a failure, so every value stays as the user typed it.
  const handleSignupError = (
    error: AxiosError<IBaseResponse>,
    payload: ISignUpPayload,
  ) => {
    const code = getErrorCode(error);
    const invite = payload.staffInvite;
    const serverMessage = error.response?.data?.message;

    if (invite && code === STAFF_INVITE_EMAIL_MUST_DIFFER) {
      setError("staffEmail", {
        type: "server",
        message: "Use a different email from your own",
      });
    } else if (invite && code === STAFF_INVITATION_ALREADY_PENDING) {
      setError("staffEmail", {
        type: "server",
        message: "This email already has a pending invitation elsewhere",
      });
    } else if (invite && code === STAFF_INVITE_EMAIL_ALREADY_REGISTERED) {
      setError("staffEmail", {
        type: "server",
        message: "This person already has an account",
      });
    } else if (code === USER_ALREADY_BELONGS_TO_BUSINESS) {
      setError("email", {
        type: "server",
        message: "Already registered. Log in instead.",
      });
      setStep(1);
    } else {
      customToast.error(serverMessage ?? "Signup failed");
    }
  };

  const submitSignup = async (includeTeam: boolean) => {
    if (includeTeam && !(await trigger([...TEAM_FIELDS]))) return;

    const data = getValues();
    const clientCount =
      parseInt(data.estimatedClientCount?.value?._id || "5", 10) || 5;
    // Omit the key entirely when there's no invite; never send null or {}.
    const staffInvite =
      includeTeam && teamHasInput(data)
        ? {
            firstName: data.staffFirstName.trim(),
            lastName: data.staffLastName.trim(),
            email: data.staffEmail.trim(),
            permissions: [...withRequired(data.staffPermissions)],
          }
        : undefined;

    const payload: ISignUpPayload = {
      firstName: data.firstName.trim(),
      lastName: data.lastName.trim(),
      email: data.email.trim(),
      password: data.password,
      confirmPassword: data.password,
      businessName: data.businessName.trim(),
      address: data.address.trim(),
      country: data.country?.value?._id || data.country?.label || "Nigeria",
      industry:
        data.industry?.value?.name ||
        data.industry?.value?._id ||
        data.industry?.label ||
        "Events",
      estimatedClientCount: clientCount,
      ...(staffInvite && { staffInvite }),
    };

    signupMutation.mutate(payload, {
      onSuccess: (response) => {
        dispatch(setInvitedEmail(staffInvite?.email ?? null));
        setPendingVerification({
          email: response.data.email,
          cooldown: response.data.resendAfterSeconds,
        });
      },
      onError: (error) =>
        handleSignupError(error as AxiosError<IBaseResponse>, payload),
    });
  };

  const handleNextStep = async (e: React.FormEvent) => {
    e.preventDefault();

    if (step === 1) {
      const isStep1Valid = await trigger([
        "firstName",
        "lastName",
        "email",
        "password",
        "agreeToTerms",
      ]);
      if (isStep1Valid) setStep(2);
    } else if (step === 2) {
      const isStep2Valid = await trigger([
        "businessName",
        "address",
        "country",
        "industry",
        "estimatedClientCount",
      ]);
      if (isStep2Valid) setStep(3);
    } else {
      await submitSignup(true);
    }
  };

  const handleBack = () => {
    if (step === 3) setStep(2);
    else if (step === 2) setStep(1);
  };

  const stepperHeader = (
    <div className="flex items-center justify-center gap-3 sm:gap-4 my-2 select-none">
      {STEPS.map((label, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        const reached = n <= step;
        const done = n < step;
        return (
          <div key={label} className="flex items-center gap-3 sm:gap-4">
            {i > 0 && <div className="w-3 sm:w-6 h-[1.5px] bg-white/40" />}
            <button
              type="button"
              disabled={!done}
              onClick={() => done && setStep(n)}
              className={cn(
                "flex items-center gap-2 text-xs sm:text-sm font-medium transition-opacity",
                step === n && "opacity-100",
                done && "opacity-80 hover:opacity-100 cursor-pointer",
                !reached && "opacity-60",
              )}
            >
              <span
                className={cn(
                  "w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                  reached
                    ? "bg-white text-[#2B3B95] shadow-sm"
                    : "bg-white/20 text-white border border-white/30",
                )}
              >
                {n}
              </span>
              <span
                className={cn(
                  "transition-colors",
                  step === n
                    ? "text-white font-semibold"
                    : reached
                      ? "text-white/80 font-medium"
                      : "text-white/70 font-medium",
                )}
              >
                {label}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );

  return (
    <>
      <AuthLayout
        title="Create your account"
        subtext="Start managing your clients and events"
        headerContent={stepperHeader}
        onFormSubmit={handleNextStep}
        loading={signupMutation.isPending}
        backButton
        backHref="/"
        onBack={step > 1 ? handleBack : undefined}
        submitButtonText={step === 3 ? "Finish setup" : "Continue"}
        secondaryActionText={step === 3 ? "Skip for now" : undefined}
        onSecondaryAction={
          step === 3 ? () => void submitSignup(false) : undefined
        }
        submitButtonIcon={<RiArrowRightLine className="h-5 w-5" />}
        footer={
          <p className="text-gray-500 dark:text-slate-400 text-sm">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-theme-primary hover:underline"
            >
              Log in
            </Link>
          </p>
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Controller
                  name="firstName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Input
                      {...field}
                      label="First Name"
                      required
                      placeholder="John"
                      type="text"
                      error={fieldState.error?.message}
                    />
                  )}
                />

                <Controller
                  name="lastName"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Input
                      {...field}
                      label="Last Name"
                      required
                      placeholder="Doe"
                      type="text"
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </div>

              <Controller
                name="email"
                control={control}
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    label="Email"
                    required
                    placeholder="johndoe@gmail.com"
                    type="email"
                    error={fieldState.error?.message}
                  />
                )}
              />

              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <Input
                    {...field}
                    label="Password"
                    required
                    placeholder="At least 8 characters"
                    type={showPassword}
                    error={errors.password?.message}
                    hidePassword={() => {
                      setShowPassword("password");
                    }}
                    showPassword={() => {
                      setShowPassword("text");
                    }}
                    password
                  />
                )}
              />

              <div className="pt-1">
                <Controller
                  name="agreeToTerms"
                  control={control}
                  render={({ field, fieldState }) => (
                    <div className="space-y-1">
                      <label className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm text-gray-600 dark:text-slate-400">
                        <input
                          type="checkbox"
                          checked={!!field.value}
                          onChange={(e) => field.onChange(e.target.checked)}
                          className="h-4 w-4 rounded border-gray-300 text-theme-primary focus:ring-theme-primary"
                        />
                        <span>
                          I agree to the{" "}
                          <Link
                            href="/terms-of-service"
                            className="font-bold text-gray-800 dark:text-slate-200 hover:underline"
                          >
                            terms
                          </Link>{" "}
                          and{" "}
                          <Link
                            href="#"
                            className="font-bold text-gray-800 dark:text-slate-200 hover:underline"
                          >
                            Privacy Policy
                          </Link>
                        </span>
                      </label>
                      {fieldState.error?.message && (
                        <p className="text-xs text-red-500 font-medium">
                          {fieldState.error.message}
                        </p>
                      )}
                    </div>
                  )}
                />
              </div>
            </motion.div>
          ) : step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <Controller
                name="businessName"
                control={control}
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    label="Business name"
                    required
                    placeholder="Kindly Studio"
                    type="text"
                    error={fieldState.error?.message}
                  />
                )}
              />

              <Controller
                name="address"
                control={control}
                render={({ field, fieldState }) => (
                  <Input
                    {...field}
                    label="Address"
                    required
                    placeholder="No 1, adegbola street"
                    type="text"
                    error={fieldState.error?.message}
                  />
                )}
              />

              <Controller
                name="country"
                control={control}
                render={({ field, fieldState }) => (
                  <Select
                    value={field.value}
                    onChange={field.onChange}
                    label="Country"
                    required
                    placeholder="Search country"
                    options={countryOptions}
                    loading={countriesQuery.isLoading}
                    validationError={fieldState.error?.message}
                  />
                )}
              />

              {/* Reminder Callout Banner */}
              <div className="rounded-xl bg-[#EEF0FD] dark:bg-slate-800/90 px-4 py-3 text-xs sm:text-sm text-[#3D4785] dark:text-indigo-200 font-medium">
                Reminders are sent in your time zone, so milestones never arrive
                late.
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Controller
                  name="industry"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Select
                      value={field.value}
                      onChange={field.onChange}
                      label="Industry"
                      required
                      placeholder="Select industry"
                      options={industryOptions}
                      loading={industriesQuery.isLoading}
                      validationError={fieldState.error?.message}
                    />
                  )}
                />

                <Controller
                  name="estimatedClientCount"
                  control={control}
                  render={({ field, fieldState }) => (
                    <Select
                      value={field.value}
                      onChange={field.onChange}
                      label="How many clients?"
                      required
                      placeholder="Select clients"
                      options={clientCountOptions}
                      validationError={fieldState.error?.message}
                    />
                  )}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.25 }}
            >
              <SignUpTeamStep
                control={control as unknown as Control<TeamFormValues>}
                hasInput={teamFilled}
                onClear={clearTeam}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </AuthLayout>

      <VerifyEmailModal
        display={!!pendingVerification}
        email={pendingVerification?.email ?? ""}
        initialCooldown={pendingVerification?.cooldown}
        submitLabel="Verify & create account"
        onClose={() => {
          setPendingVerification(null);
          dispatch(setInvitedEmail(null));
        }}
        // A wrong email means a mistake in step 1; the entered values are kept.
        onChangeEmail={() => {
          setPendingVerification(null);
          dispatch(setInvitedEmail(null));
          setStep(1);
        }}
      />
    </>
  );
}
