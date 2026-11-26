import { withApi, success } from "@/lib/api";
import { requireUser } from "@/lib/auth";

export const GET = withApi(async (request) => {
  const user = await requireUser(request);
  return success({ id: user.id, name: user.name, email: user.email, role: user.role, currency: user.currency });
});
