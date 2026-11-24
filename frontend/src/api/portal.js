import { apiClient } from "./client.js";

export const getPortalMe = () => apiClient.get("/api/v1/portal/me");

// Donor
export const listDonorNotifications = () => apiClient.get("/api/v1/portal/donor/notifications");
export const respondDonorNotification = (id, response) =>
  apiClient.post(`/api/v1/portal/donor/notifications/${id}/respond`, { response });
export const setDonorAvailability = (available) =>
  apiClient.patch("/api/v1/portal/donor/availability", { available });

// Blood bank
export const getBankInventory = () => apiClient.get("/api/v1/portal/bank/inventory");
export const saveBankInventory = (group, body) =>
  apiClient.put(`/api/v1/portal/bank/inventory/${encodeURIComponent(group)}`, body);
export const listBankNotifications = () => apiClient.get("/api/v1/portal/bank/notifications");
export const respondBankNotification = (id, body) =>
  apiClient.post(`/api/v1/portal/bank/notifications/${id}/respond`, body);

// Hospital staff
export const listHospitalAlerts = () => apiClient.get("/api/v1/hospital-alerts");
export const markHospitalAlertRead = (id) => apiClient.post(`/api/v1/hospital-alerts/${id}/read`);
export const getRequestResponses = (requestId) =>
  apiClient.get(`/api/v1/blood-requests/${requestId}/responses`);

export function getRequestOrder(requestId) {
  return apiClient.get(`/api/v1/blood-requests/${requestId}/order`);
}

export const alertNearbyDonors = (requestId) =>
  apiClient.post(`/api/v1/blood-requests/${requestId}/alert-donors`);
export const confirmDelivery = (requestId) =>
  apiClient.post(`/api/v1/blood-requests/${requestId}/confirm-delivery`);

export const getDonorCandidates = (requestId) => apiClient.get(`/api/v1/blood-requests/${requestId}/donor-candidates`);
export const alertDonors = (requestId, donorIds) =>
  apiClient.post(`/api/v1/blood-requests/${requestId}/alert-donors`, donorIds ? { donor_ids: donorIds } : {});

export const getBankCandidates = (requestId) => apiClient.get(`/api/v1/blood-requests/${requestId}/bank-candidates`);
export const alertBanks = (requestId, bankIds) =>
  apiClient.post(`/api/v1/blood-requests/${requestId}/alert-banks`, bankIds ? { bank_ids: bankIds } : {});
