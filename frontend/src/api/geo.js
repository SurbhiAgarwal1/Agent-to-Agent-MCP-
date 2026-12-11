import { apiClient } from "./client.js";

// Address in words <-> coordinates (the server does the lookup; nobody types latitude/longitude).
export const searchAddress = (q) => apiClient.get(`/api/v1/geo/search?q=${encodeURIComponent(q)}`);
export const reverseAddress = (lat, lon) => apiClient.get(`/api/v1/geo/reverse?lat=${lat}&lon=${lon}`);
