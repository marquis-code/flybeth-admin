import { GATEWAY_ENDPOINT, GATEWAY_ENDPOINT_WITH_AUTH } from "../axios.config";

export const authApiFactory = {
    login(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/login", payload);
    },
    register(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/register", payload);
    },
    acceptInvitation(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/accept-invite", payload);
    },
    refreshToken(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/refresh", payload); // Note: Backend uses jwt-refresh guard
    },
    forgotPassword(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/forgot-password", payload);
    },
    resetPassword(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/reset-password", payload);
    },
    changePassword(payload: { currentPassword: string; newPassword: string }) {
        return GATEWAY_ENDPOINT_WITH_AUTH.patch("/auth/change-password", payload);
    },
    verifyOtp(payload: any) {
        return GATEWAY_ENDPOINT.post("/auth/verify-otp", payload);
    },
    resendOtp(payload: { email: string }) {
        return GATEWAY_ENDPOINT.post("/auth/resend-otp", payload);
    },
    logout() {
        return GATEWAY_ENDPOINT_WITH_AUTH.post("/auth/logout");
    }
};
