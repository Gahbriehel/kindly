import type { IBaseResponse } from "./base";

export type TourStatus = "COMPLETED" | "SKIPPED";

export interface ITourProgress {
  status: TourStatus;
  /** Content version the user saw; a lower one than the app's means unseen. */
  version: number;
  seenSteps: string[];
  completedAt: string;
}

/** Keyed by tour id. A missing key means the tour was never seen. */
export type ITutorialProgress = Record<string, ITourProgress>;

export interface IRecordTourPayload {
  status: TourStatus;
  version: number;
  seenSteps: string[];
}

export interface ITutorialProgressResponse extends IBaseResponse {
  data: { tutorialProgress: ITutorialProgress };
}

export interface IRecordTourResponse extends ITutorialProgressResponse {
  data: {
    tour: ITourProgress & { tourId: string };
    tutorialProgress: ITutorialProgress;
  };
}
