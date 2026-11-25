import type { IBaseResponse } from "./base";

export interface INotificationSettings {
  birthdayEmailsEnabled: boolean;
}

export interface INotificationSettingsResponse extends IBaseResponse {
  settings: INotificationSettings;
}

export type IUpdateNotificationSettingsPayload = Partial<INotificationSettings>;
