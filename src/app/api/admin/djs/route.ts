import { adminRoute, parseJson } from "@/lib/api";
import { saveDj } from "@/lib/djs";
import { listDjs } from "@/lib/queries/djs";
import { djInput } from "@/lib/validators";

export const GET = adminRoute(async () => Response.json(listDjs({ activeOnly: false })));

export const POST = adminRoute(async (req) => {
  return Response.json(saveDj(null, await parseJson(req, djInput)), { status: 201 });
});
