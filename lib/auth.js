import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { HttpError } from "./errors";
import connectDB from "./db";
import User from "@/models/User";

export const COOKIE_NAME = "finance_access";
const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");
  return new TextEncoder().encode(process.env.JWT_SECRET);
};

export async function createToken(user) {
  return new SignJWT({ role: user.role, email: user.email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user._id.toString())
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function verifyToken(token) {
  const { payload } = await jwtVerify(token, secret());
  return payload;
}

export async function requireUser(request, roles = ["user", "admin"]) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) throw new HttpError(401, "Please sign in");
  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    throw new HttpError(401, "Session is invalid or expired");
  }
  await connectDB();
  const user = await User.findById(payload.sub).select("-passwordHash");
  if (!user || !user.active) throw new HttpError(401, "Account is unavailable");
  if (!roles.includes(user.role)) throw new HttpError(403, "You do not have permission to access this resource");
  return user;
}

export async function getSessionUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;
  let payload;
  try {
    payload = await verifyToken(token);
  } catch {
    return null;
  }
  await connectDB();
  return await User.findById(payload.sub).select("-passwordHash");
}
