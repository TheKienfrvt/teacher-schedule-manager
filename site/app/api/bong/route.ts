import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../../chatgpt-auth";
import { createBongService } from "../../../src/composition/bong.ts";
import { createBongPost } from "../../../src/web/http/bong-handler.ts";

export const dynamic = "force-dynamic";

export const POST = createBongPost({
  getUser: getChatGPTUser,
  getService: () => env.DB ? createBongService(env.DB) : null,
  logError: (error) => console.error("Bông API failed", error),
});
