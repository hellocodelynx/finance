import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { COOKIE_NAME } from "@/lib/auth";

export const POST = withApi(async () => {
  const response = NextResponse.json({ success: true, data: { message: "Signed out" } });
  response.cookies.set(COOKIE_NAME, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  return response;
});
