import axios from "axios";
import type {
  IRecordTourPayload,
  IRecordTourResponse,
  ITutorialProgressResponse,
} from "../models/tour";

export async function recordTour(tourId: string, payload: IRecordTourPayload) {
  const response = await axios.patch<IRecordTourResponse>(
    `/auth/me/tours/${tourId}`,
    payload,
  );
  return response.data;
}

export async function resetAllTours() {
  const response =
    await axios.delete<ITutorialProgressResponse>(`/auth/me/tours`);
  return response.data;
}
