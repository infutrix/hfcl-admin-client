import api from "@/lib/helper/axiosInstance";

export default class Auth {
  static async studentSignup(data: FormData): Promise<any> {
    return await api.post("/api/v1/auth/signup", data);
  }

  static async verifySignupOtp(data: any): Promise<any> {
    return await api.post("/api/v1/auth/verify-signup-otp", data);
  }
  static async login(data: any): Promise<any> {
    return await api.post("/api/v1/auth/login", data);
  }

  static async verifyLoginOtp(data: any): Promise<any> {
    return await api.post("/api/v1/auth/verify-login-otp", data);
  }

  static async sendForgotPwdOtp(data: any): Promise<any> {
    return await api.post("/api/v1/auth/send-forgot-password-otp", data);
  }

  static async sendSignupPwdOtp(data: any): Promise<any> {
    return await api.post("/api/v1/auth/resend-signup-otp", data);
  }

  static async verifyForgotPwdOtp(data: any): Promise<any> {
    return await api.post("/api/v1/auth/vefify-forgot-password-otp", data);
  }

  static async resetPassword(data: any): Promise<any> {
    return api.post("/api/v1/auth/reset-forgot-password", data, {
      headers: {
        Authorization: `Bearer ${data.token}`,
      },
    });
  }

  static async refresh(): Promise<any> {
    const response: any = await api.post("/api/v1/auth/refresh");
    return response;
  }

  static async logout(): Promise<any> {
    return await api.post("/api/v1/auth/logout");
  }
}
