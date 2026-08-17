import type { Repo } from "./types";
import { memRepo } from "./memRepo";
import { makeD1Repo, type D1Database } from "./d1Repo";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export { memRepo };

/**
 * On Cloudflare Workers, getCloudflareContext().env.DB resolves to the D1
 * binding from wrangler.toml. Locally (`next dev` without the binding) we fall
 * back to an in-memory store so the app is fully usable offline.
 */
export async function getRepo(): Promise<Repo> {
  try {
    const ctx = await getCloudflareContext({ async: true });
    const env = ctx?.env as { DB?: D1Database } | undefined;
    if (env?.DB) return makeD1Repo(env.DB);
  } catch {
    // Cloudflare context unavailable (plain next dev), so fall through to memory.
  }
  return memRepo;
}
