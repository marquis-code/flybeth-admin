import { GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const dealBookingsApi = {
  list(params: any = {}) {
    return GATEWAY_ENDPOINT_WITH_AUTH.get("/deal-bookings/admin", { params });
  },
  stats() {
    return GATEWAY_ENDPOINT_WITH_AUTH.get("/deal-bookings/admin/stats");
  },
  setStatus(id: string, status: string) {
    return GATEWAY_ENDPOINT_WITH_AUTH.patch(`/deal-bookings/admin/${id}/status`, { status });
  },
};
