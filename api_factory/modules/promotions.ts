import { GATEWAY_ENDPOINT, GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const promotionsApi = {
  getPublic(placement?: string) {
    return GATEWAY_ENDPOINT.get("/promotions", { params: placement ? { placement } : {} });
  },
  getAdmin(placement?: string) {
    return GATEWAY_ENDPOINT_WITH_AUTH.get("/promotions/admin", { params: placement ? { placement } : {} });
  },
  seedSamples() {
    return GATEWAY_ENDPOINT_WITH_AUTH.post("/promotions/admin/samples");
  },
  removeSamples() {
    return GATEWAY_ENDPOINT_WITH_AUTH.delete("/promotions/admin/samples");
  },
  create(data: any) {
    return GATEWAY_ENDPOINT_WITH_AUTH.post("/promotions", data);
  },
  update(id: string, data: any) {
    return GATEWAY_ENDPOINT_WITH_AUTH.post(`/promotions/${id}`, data);
  },
  remove(id: string) {
    return GATEWAY_ENDPOINT_WITH_AUTH.delete(`/promotions/${id}`);
  },
};
