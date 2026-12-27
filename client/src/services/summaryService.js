import { apiRequest } from "./apiClient";

export function getSummary() {
  return apiRequest("/summary", {
    method: "GET",
  });
}

export function getBreakdown({ startDate, endDate }) {
  const params = new URLSearchParams();
  if (startDate) params.set("start_date", startDate);
  if (endDate) params.set("end_date", endDate);
  const qs = params.toString();
  return apiRequest(`/summary/breakdown${qs ? `?${qs}` : ""}`, {
    method: "GET",
  });
}
