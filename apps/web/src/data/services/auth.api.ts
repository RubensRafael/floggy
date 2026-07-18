"use server";

import type { AuthResponseDto } from "@repo/shared";
import { responseHandler } from "../helpers/responseHandler";
import { setCookie, deleteCookie } from "./cookies.api";

export async function register(email: string, password: string) {
  const res = await responseHandler<AuthResponseDto>("/auth/register", {
    method: "POST",
    body: { email, password },
  });
  if (res.data) {
    await setCookie("auth_token", res.data.accessToken);
  }
  return res;
}

export async function login(email: string, password: string) {
  const res = await responseHandler<AuthResponseDto>("/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (res.data) {
    await setCookie("auth_token", res.data.accessToken);
  }
  return res;
}

export async function logout() {
  await deleteCookie("auth_token");
}
