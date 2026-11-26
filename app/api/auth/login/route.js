import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import { withApi, readJson } from "@/lib/api";
import { HttpError } from "@/lib/errors";
import { z } from "zod";
import { createToken, COOKIE_NAME } from "@/lib/auth";
import User from "@/models/User";

export const runtime = "nodejs";
const loginSchema = z.object({ email: z.string().email().transform((value) => value.toLowerCase()), password: z.string().min(1).max(72) });
const attempts = globalThis.loginAttempts || new Map();
globalThis.loginAttempts = attempts;

export const POST = withApi(async (request) => {
  const body = await readJson(request, loginSchema);
  const key = `${request.headers.get("x-forwarded-for") || "local"}:${body.email}`;
  const now = Date.now();
  const record = attempts.get(key);
  if (record && record.count >= 8 && now - record.startedAt < 15 * 60 * 1000) throw new HttpError(429, "Too many sign-in attempts. Try again in 15 minutes.");
  if (!record || now - record.startedAt >= 15 * 60 * 1000) attempts.set(key, { count: 0, startedAt: now });
  await connectDB();
  const user = await User.findOne({ email: body.email }).select("+passwordHash");
  const valid = user && user.active && await bcrypt.compare(body.password, user.passwordHash);
  if (!valid) {
    attempts.get(key).count += 1;
    throw new HttpError(401, "Email or password is incorrect");
  }
  attempts.delete(key);
  const token = await createToken(user);
  const response = NextResponse.json({ success: true, data: { id: user.id, name: user.name, email: user.email, role: user.role } });
  response.cookies.set(COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 7 * 24 * 60 * 60 });
  return response;
});
