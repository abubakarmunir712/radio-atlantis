import type { NowPlayingPayload } from "@/lib/now-playing";
import type { PostCard } from "@/lib/queries/posts";
import type { ShowView } from "@/lib/queries/shows";
import type { Settings } from "@/lib/settings";

export type HomeData = {
  s: Settings;
  np: NowPlayingPayload | null;
  onNow: ShowView | null;
  upNext: ShowView | null;
  posts: PostCard[];
};
