import { apiRequest } from "./apiClient";

export function getCharges(params = {}) {
  return apiRequest("/charges", {
    method: "GET",
    params,
  });
}

export function deleteCharge(id) {
  return apiRequest(`/charges/${id}`, {
    method: "DELETE",
  });
}
