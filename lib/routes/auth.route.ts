import type { LoginFormData, LoginResponse } from "../schema/auth.schema";

export default class Auth {
  static async login(data: LoginFormData): Promise<LoginResponse> {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) throw json;
    return json as LoginResponse;
  }
}

