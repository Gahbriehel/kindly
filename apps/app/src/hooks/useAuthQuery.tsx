import { useMutation } from "@tanstack/react-query";
import {
  changePassword,
  forgotPassword,
  resetPassword,
  login,
  logout,
  signup,
  verifyEmail,
  resendVerification,
  updateIndividualProfile,
  updateCompanyProfile,
} from "@/src/services/auth";
import type {
  IResendVerificationPayload,
  IResendVerificationResponse,
  IUserData,
  IVerifyEmailPayload,
  IVerifyEmailResponse,
} from "@/src/models/auth";
import type { IBaseResponse } from "@/src/models/base";
import { useAppDispatch } from "@/src/hooks/useAppDispatch";
import { setUser, setToken, logOut } from "@/src/store/slices/auth";
import { openWelcome } from "@/src/store/slices/onboarding";
import { customToast } from "@/src/helpers/customToast";
import { toastUnhandledError } from "@/src/helpers/axiosErrorToast";
import { getErrorCode, isInlineSignupCode } from "@/src/helpers/signup";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";
import { useAppSelector } from "./useAppSelector";
import { queryClient } from "../utils/Providers";
import { broadcastAuth } from "../utils/session";

export function useLoginMutation() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  return useMutation({
    mutationFn: login,
    onSuccess: (response) => {
      const { accessToken, user } = response.data;
      dispatch(setToken(accessToken));
      dispatch(setUser(user));
      customToast.success(response.message);
      router.push("/dashboard");
    },
    onError: (error: AxiosError<IBaseResponse>) =>
      toastUnhandledError(error, "Login failed"),
  });
}

// Sign-up issues no session. The caller opens the verification modal from
// the response, and a successful verify (below) is what signs the user in.
export function useSignupMutation() {
  return useMutation({
    mutationFn: signup,
    // The form reports staff-invite and duplicate-account errors inline.
    onError: (error: AxiosError<IBaseResponse>) => {
      if (isInlineSignupCode(getErrorCode(error))) return;
      toastUnhandledError(error, "Signup failed");
    },
  });
}

// Callers show failures inline, and the axios interceptor skips its toast
// for these endpoints.
export function useVerifyEmailMutation() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  return useMutation<
    IVerifyEmailResponse,
    AxiosError<IBaseResponse>,
    IVerifyEmailPayload
  >({
    mutationFn: verifyEmail,
    onSuccess: (response) => {
      const { accessToken, user } = response.data;
      dispatch(setToken(accessToken));
      dispatch(setUser(user));
      dispatch(openWelcome());
      router.push("/dashboard");
    },
  });
}

export function useResendVerificationMutation() {
  return useMutation<
    IResendVerificationResponse,
    AxiosError<IBaseResponse>,
    IResendVerificationPayload
  >({ mutationFn: resendVerification });
}

export function useForgotPasswordMutation() {
  const router = useRouter();
  return useMutation({
    mutationFn: forgotPassword,
    onSuccess: (response) => {
      customToast.success(response.message);
      router.push("/login");
    },
    onError: (error: AxiosError<{ message: string }>) =>
      toastUnhandledError(error, "Couldn't send the reset link"),
  });
}

export function useResetPasswordMutation() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  // The global axios interceptor already toasts the backend's error message.
  return useMutation({
    mutationFn: resetPassword,
    onSuccess: (response) => {
      customToast.success(response.message);
      // The backend has ended every session, so drop any local auth state too.
      dispatch(logOut());
      queryClient.clear();
      broadcastAuth({ type: "logout" });
      router.replace("/login");
    },
  });
}

export function useChangePasswordMutation() {
  // This session stays signed in; the backend only ends the other sessions.
  return useMutation({
    mutationFn: changePassword,
    onSuccess: (response) => {
      customToast.success(response.message);
    },
    onError: (error: AxiosError<{ message: string }>) =>
      toastUnhandledError(error, "Change password failed"),
  });
}

export function useUpdateProfileMutation() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  return useMutation({
    mutationFn: updateIndividualProfile,
    onSuccess: (response) => {
      customToast.success(response.message || "Profile updated successfully");
      dispatch(
        setUser({
          ...user,
          ...response.data.user,
        } as IUserData),
      );
    },
    onError: (error: AxiosError<{ message: string }>) =>
      toastUnhandledError(error, "Failed to update profile"),
  });
}

export function useUpdateCompanyProfileMutation() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);

  return useMutation({
    mutationFn: updateCompanyProfile,
    onSuccess: (response) => {
      customToast.success(
        response.message || "Business profile updated successfully",
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const responseData = response.data as any;
      const updatedCompany =
        responseData?.company || responseData?.user?.company || responseData;

      if (updatedCompany && user) {
        dispatch(
          setUser({
            ...user,
            company: {
              ...user.company,
              ...updatedCompany,
            },
          } as IUserData),
        );
      }
      // Same company row; a renamed business changes the auto invoice prefix
      queryClient.invalidateQueries({ queryKey: ["invoice-settings"] });
    },
    onError: (error: AxiosError<{ message: string }>) =>
      toastUnhandledError(error, "Failed to update business profile"),
  });
}

export function useLogoutMutation() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  return useMutation({
    mutationFn: () => logout(),
    onSuccess: (response) => {
      dispatch(logOut());
      queryClient.clear();
      broadcastAuth({ type: "logout" });
      router.push("/login");
      customToast.success(response?.message || "Logged out successfully");
    },
    onError: (error: AxiosError<{ message: string }>) => {
      toastUnhandledError(error, "Logout failed");
      dispatch(logOut());
      queryClient.clear();
      broadcastAuth({ type: "logout" });
      router.push("/login");
    },
  });
}
