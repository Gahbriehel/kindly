import { createSlice } from "@reduxjs/toolkit";

interface OnboardingState {
  welcomeOpen: boolean;
}

const initialState: OnboardingState = { welcomeOpen: false };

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
    },
  },
});

export const { openWelcome, closeWelcome } = onboarding.actions;
export default onboarding.reducer;
