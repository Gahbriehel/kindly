import { IBaseResponse } from "./base";
import { Permission } from "./permission";
import type { IInviteStaffPayload } from "./staff";
import type { ITutorialProgress } from "./tour";

export type UserRole = "OWNER" | "STAFF";

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface ILoginResponse extends IBaseResponse {
  data: {
    accessToken: string;
    user: IUserData;
  };
}

export interface ISignUpPayload {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  confirmPassword: string;

  businessName: string;
  address: string;
  country: string;
  industry: string;
  estimatedClientCount: number;

  /** Omit entirely when no teammate is being invited; never send null or {}. */
  staffInvite?: IInviteStaffPayload;
}

/** Sign-up issues no session: the owner must confirm the emailed code first. */
export interface ISignUpResponse extends IBaseResponse {
  data: {
    email: string;
    expiresInSeconds: number;
    resendAfterSeconds: number;
  };
}

export interface IVerifyEmailPayload {
  email: string;
  code: string;
}

/** Same payload as login. */
export type IVerifyEmailResponse = ILoginResponse;

export interface IResendVerificationPayload {
  email: string;
}

export interface IResendVerificationResponse extends IBaseResponse {
  data: {
    expiresInSeconds: number;
    resendAfterSeconds: number;
  };
}

export interface IProfileResponse extends IBaseResponse {
  data: {
    user: IUserData;
  };
}

export interface IUserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  emailVerified?: boolean;
  role?: UserRole;
  companyId: string;
  company: ICompanyData;
  permissions?: Permission[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  staffCount: number;
  hasStaff: boolean;
  client_limit: IClientLimit;
  subscription?: ISubscriptionStatus;
  /** Tours auto-start only when true; false for accounts that predate tours. */
  tutorialAutoStart?: boolean;
  tutorialProgress?: ITutorialProgress;
}

export type SubscriptionStatus = "ACTIVE" | "EXPIRED";

export interface ISubscriptionStatus {
  tier: string;
  status: SubscriptionStatus;
  is_active: boolean;
  is_expired: boolean;
  /** False means every write request will be rejected by the server. */
  can_write: boolean;
  start_at: string;
  end_at: string;
  days_remaining: number;
  is_expiring_soon: boolean;
}

export interface IClientLimit {
  used: number;
  max: number;
  percentage: number;
  remaining: number;
  is_nearing_limit: boolean;
  is_reached: boolean;
}

export interface IUpdateProfilePayload {
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  avatarUrl: string;
}

export interface IRefreshResponse extends IBaseResponse {
  data: {
    accessToken: string;
  };
}

export interface IResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface IUpdatePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ICompanyData {
  id: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
  businessName: string;
  industry: string;
  estimatedClientCount: number;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  country?: string | null;
  logoUrl?: string | null;
  website?: string | null;
  description?: string | null;
  billingAddress?: string | null;
  registrationNumber?: string | null;
  taxId?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  nextInvoiceNumber?: number;
  subscriptionTier: string;
  subscriptionStartAt: string;
  subscriptionEndAt: string;
  subscriptionActive: boolean;
  subscription?: ISubscriptionStatus;
}

export interface IUpdateCompanyPayload {
  businessName?: string;
  industry?: string;
  estimatedClientCount?: number;
  email?: string;
  phoneNumber?: string | null;
  address?: string | null;
  country?: string | null;
  website?: string | null;
  description?: string | null;
  billingAddress?: string | null;
  registrationNumber?: string | null;
  taxId?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  nextInvoiceNumber?: number;
  logoUrl?: string | null;
}

export interface ICompanyProfileResponse extends IBaseResponse {
  data: {
    company: ICompanyData;
  };
}
