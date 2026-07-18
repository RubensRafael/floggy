"use server";

import { cookies } from "next/headers";

const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export async function getCookie(name: string): Promise<string | null> {
  const store = await cookies();
  return store.get(name)?.value ?? null;
}

export async function setCookie(name: string, value: string): Promise<void> {
  const store = await cookies();
  store.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NEXT_PUBLIC_APP_ENV !== "development",
    path: "/",
    maxAge: TOKEN_MAX_AGE_SECONDS,
  });
}

export async function deleteCookie(name: string): Promise<void> {
  const store = await cookies();
  store.delete(name);
}
