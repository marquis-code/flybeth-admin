import { GATEWAY_ENDPOINT, GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const siteContentApi = {
  /** Public key → value map. */
  getAll() {
    return GATEWAY_ENDPOINT.get("/site-content");
  },
  /** Grouped fields with labels, for the editor. */
  getAdmin() {
    return GATEWAY_ENDPOINT_WITH_AUTH.get("/site-content/admin");
  },
  save(entries: Array<{ key: string; value: any }>) {
    return GATEWAY_ENDPOINT_WITH_AUTH.put("/site-content", { entries });
  },
  reset(keys?: string[]) {
    return GATEWAY_ENDPOINT_WITH_AUTH.post("/site-content/reset", { keys });
  },
};
