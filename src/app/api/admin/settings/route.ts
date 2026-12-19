import { adminRoute, parseJson } from "@/lib/api";
import { getSettings, saveSettings, settingsUpdateSchema } from "@/lib/settings";

export const GET = adminRoute(async () => Response.json(getSettings()));

export const PUT = adminRoute(async (req) => {
  const update = await parseJson(req, settingsUpdateSchema);
  return Response.json(saveSettings(update));
});
