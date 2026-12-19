import { db, schema } from "@/db";
import { adminRoute, parseJson } from "@/lib/api";
import { listShows } from "@/lib/queries/shows";
import { showInput } from "@/lib/validators";

export const GET = adminRoute(async () => Response.json(listShows()));

export const POST = adminRoute(async (req) => {
  const input = await parseJson(req, showInput);
  const row = db().insert(schema.shows).values(input).returning().get();
  return Response.json(row, { status: 201 });
});
