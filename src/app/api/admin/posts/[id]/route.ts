import { adminRoute, parseId, parseJson } from "@/lib/api";
import { deletePost, postInput, savePost } from "@/lib/posts";

export const PUT = adminRoute<{ id: string }>(async (req, { params }) => {
  const input = await parseJson(req, postInput);
  return Response.json(savePost(parseId(params.id), input));
});

export const DELETE = adminRoute<{ id: string }>(async (_req, { params }) => {
  deletePost(parseId(params.id));
  return Response.json({ ok: true });
});
