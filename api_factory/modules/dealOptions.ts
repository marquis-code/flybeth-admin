import { GATEWAY_ENDPOINT, GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const dealOptionsApi = {
  getPublic(group?: string) {
    return GATEWAY_ENDPOINT.get("/deal-options", { params: group ? { group } : {} });
  },
  getAdmin(group?: string) {
    return GATEWAY_ENDPOINT_WITH_AUTH.get("/deal-options/admin", { params: group ? { group } : {} });
  },
  create(data: any) {
    return GATEWAY_ENDPOINT_WITH_AUTH.post("/deal-options", data);
  },
  update(id: string, data: any) {
    return GATEWAY_ENDPOINT_WITH_AUTH.patch(`/deal-options/${id}`, data);
  },
  remove(id: string) {
    return GATEWAY_ENDPOINT_WITH_AUTH.delete(`/deal-options/${id}`);
  },
  seedSamples() {
    return GATEWAY_ENDPOINT_WITH_AUTH.post("/deal-options/admin/samples");
  },
  removeSamples() {
    return GATEWAY_ENDPOINT_WITH_AUTH.delete("/deal-options/admin/samples");
  },
};
