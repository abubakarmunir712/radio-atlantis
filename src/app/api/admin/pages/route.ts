import { adminRoute, parseJson } from "@/lib/api";
import { savePage } from "@/lib/pages";
import { pageInput } from "@/lib/validators";

export const POST = adminRoute(async (req) => Response.json(savePage(null, await parseJson(req, pageInput)), { status: 201 }));
