import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getNotificationSettings,
  updateNotificationSettings,
} from "../services/notificationSettings";
import type { IUpdateNotificationSettingsPayload } from "../models/notificationSettings";

const KEY = ["notification-settings"];

export function useNotificationSettingsQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: getNotificationSettings,
    // A 404 means the backend isn't updated yet: treat it as unknown.
    retry: false,
  });
}

export function useUpdateNotificationSettings({
  onSuccess,
}: { onSuccess?: () => void } = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: IUpdateNotificationSettingsPayload) =>
      updateNotificationSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEY });
      onSuccess?.();
    },
  });
}
