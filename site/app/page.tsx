import { chatGPTSignInPath, getChatGPTUser } from "./chatgpt-auth";
import SiteApp from "./site-app";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();
  if (!user) return <main className="login-page"><h1>Bông</h1><p>Đăng nhập để xem lịch dạy của mình.</p><a href={chatGPTSignInPath("/")} target="_top">Đăng nhập với ChatGPT</a></main>;
  return <SiteApp displayName={user.displayName} />;
}
