import axios from "axios";
import type {
  ILoginResponse,
  ILoginPayload,
  ISignUpPayload,
  ISignUpResponse,
  IRefreshResponse,
  IVerifyEmailPayload,
  IVerifyEmailResponse,
  IResendVerificationPayload,
  IResendVerificationResponse,
  IUpdatePasswordPayload,
  IResetPasswordPayload,
  IUpdateProfilePayload,
  IUpdateCompanyPayload,
  IProfileResponse,
  ICompanyProfileResponse,
} from "../models/auth";
import { IBaseResponse } from "../models/base";

export async function login(payload: ILoginPayload) {
  const response = await axios.post<ILoginResponse>(`/auth/login`, payload);
  return response.data;
}

export async function signup(payload: ISignUpPayload) {
  const response = await axios.post<ISignUpResponse>(`/auth/register`, payload);
  return response.data;
}

export async function verifyEmail(payload: IVerifyEmailPayload) {
  const response = await axios.post<IVerifyEmailResponse>(
    `/auth/verify-email`,
    payload,
  );
  return response.data;
}

export async function resendVerification(payload: IResendVerificationPayload) {
  const response = await axios.post<IResendVerificationResponse>(
    `/auth/resend-verification`,
    payload,
  );
  return response.data;
}

export async function logout() {
  const response = await axios.post(`/auth/logout`);
  return response.data;
}

export async function refreshTokenRequest() {
  const response = await axios.post<IRefreshResponse>(`/auth/refresh`);
  return response.data;
}

export async function forgotPassword(payload: { email: string }) {
  const response = await axios.post<IBaseResponse>(
    `/auth/forgot-password`,
    payload,
  );
  return response.data;
}

// Email-link flow: the token comes from the reset email, not the session.
export async function resetPassword(payload: IResetPasswordPayload) {
  const response = await axios.post<IBaseResponse>(
    `/auth/reset-password`,
    payload,
  );
  return response.data;
}

// Signed-in flow: authenticated by the access token plus the current password.
export async function changePassword(payload: IUpdatePasswordPayload) {
  const response = await axios.post<IBaseResponse>(
    `/auth/change-password`,
    payload,
  );
  return response.data;
}

export async function getProfile() {
  const response = await axios.get<IProfileResponse>(`/auth/me`);
  return response.data;
}

export async function updateIndividualProfile(payload: IUpdateProfilePayload) {
  const response = await axios.patch<IProfileResponse>(`/auth/me`, payload);
  return response.data;
}

export async function updateCompanyProfile(payload: IUpdateCompanyPayload) {
  const response = await axios.patch<
    ICompanyProfileResponse | IProfileResponse
  >(`/auth/company`, payload);
  return response.data;
}
