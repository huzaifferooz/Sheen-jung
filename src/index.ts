import { arena } from "./arena";
interface Env { DB: D1Database; ASSETS: Fetcher }
export default {
 async fetch(request: Request, env: Env): Promise<Response> {
  if (new URL(request.url).pathname === "/api/arena") return arena(request, env.DB);
  return env.ASSETS.fetch(request);
 }
};
