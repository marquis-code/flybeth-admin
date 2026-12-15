import { GATEWAY_ENDPOINT, GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const packagesApi = {
    getAll(params: any = {}) {
        return GATEWAY_ENDPOINT.get("/packages", { params });
    },
    /** Includes drafts; admin-only. */
    getAdminList(params: any = {}) {
        return GATEWAY_ENDPOINT_WITH_AUTH.get("/packages/admin/list", { params });
    },
    getById(id: string) {
        return GATEWAY_ENDPOINT.get(`/packages/${id}`);
    },
    create(data: any) {
        return GATEWAY_ENDPOINT_WITH_AUTH.post("/packages", data);
    },
    update(id: string, data: any) {
        return GATEWAY_ENDPOINT_WITH_AUTH.post(`/packages/${id}`, data);
    },
    seedSamples(type?: string) {
        return GATEWAY_ENDPOINT_WITH_AUTH.post("/packages/admin/samples", null, { params: type ? { type } : {} });
    },
    removeSamples(type?: string) {
        return GATEWAY_ENDPOINT_WITH_AUTH.delete("/packages/admin/samples", { params: type ? { type } : {} });
    },
    duplicate(id: string) {
        return GATEWAY_ENDPOINT_WITH_AUTH.post(`/packages/${id}/duplicate`);
    },
    remove(id: string) {
        return GATEWAY_ENDPOINT_WITH_AUTH.delete(`/packages/${id}`);
    },
    /** Public URL, ready-to-post caption, hashtags and per-platform share links. */
    getShare(id: string) {
        return GATEWAY_ENDPOINT.get(`/packages/${id}/share`);
    },
};
