import { adminRoute, parseJson } from "@/lib/api";
import { postInput, savePost } from "@/lib/posts";

export const POST = adminRoute(async (req) => {
  const input = await parseJson(req, postInput);
  return Response.json(savePost(null, input), { status: 201 });
});
