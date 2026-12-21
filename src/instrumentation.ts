export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Open the database at boot so migrations and the first-run seed happen
    // on startup rather than on the first request.
    const { db } = await import("@/db");
    db();
    // Keep the play log ("everything that was played") filling around the clock.
    const { startNowPlayingPoller } = await import("@/lib/now-playing");
    startNowPlayingPoller();
  }
}
