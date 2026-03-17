import { request } from "../request";
import type { UsageSummary } from "../types";

export const usageApi = {
  getUsageSummary: (days: number = 7) =>
    request<UsageSummary>(`/usage/summary?days=${days}`),
};
