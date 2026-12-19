import { adminRoute } from "@/lib/api";
import { destroySession } from "@/lib/auth/session";

export const POST = adminRoute(async () => {
  await destroySession();
  return Response.json({ ok: true });
});
