import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import { withApi, success, readJson } from "@/lib/api";
import { HttpError } from "@/lib/errors";
import { registerSchema } from "@/lib/validation";
import User from "@/models/User";

export const POST = withApi(async (request) => {
  const body = await readJson(request, registerSchema);
  await connectDB();
  if (await User.exists({ email: body.email })) throw new HttpError(409, "An account with this email already exists");
  const user = await User.create({ name: body.name, email: body.email, passwordHash: await bcrypt.hash(body.password, 12) });
  return success({ id: user.id, name: user.name, email: user.email }, 201);
});
