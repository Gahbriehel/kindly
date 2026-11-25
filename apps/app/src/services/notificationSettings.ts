import axios from "axios";
import type {
  INotificationSettingsResponse,
  IUpdateNotificationSettingsPayload,
} from "../models/notificationSettings";

export async function getNotificationSettings(): Promise<INotificationSettingsResponse> {
  const response = await axios.get<INotificationSettingsResponse>(
    "/notification-settings",
  );
  return response.data;
}

export async function updateNotificationSettings(
  payload: IUpdateNotificationSettingsPayload,
): Promise<INotificationSettingsResponse> {
  const response = await axios.patch<INotificationSettingsResponse>(
    "/notification-settings",
    payload,
  );
  return response.data;
}
