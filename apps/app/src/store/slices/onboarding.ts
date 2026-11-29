import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface OnboardingState {
  welcomeOpen: boolean;
  /** Teammate invited at sign-up; emailed once the owner verifies. */
  invitedEmail: string | null;
}

const initialState: OnboardingState = {
  welcomeOpen: false,
  invitedEmail: null,
};

// UI-only state; deliberately not persisted (see the store's whitelist).
export const onboarding = createSlice({
  name: "onboarding",
  initialState,
  reducers: {
    openWelcome: (state) => {
      state.welcomeOpen = true;
    },
    closeWelcome: (state) => {
      state.welcomeOpen = false;
      state.invitedEmail = null;
    },
    setInvitedEmail: (state, action: PayloadAction<string | null>) => {
      state.invitedEmail = action.payload;
    },
  },
});

export const { openWelcome, closeWelcome, setInvitedEmail } =
  onboarding.actions;
export default onboarding.reducer;
