import type { BongService } from "../../business/contracts/bong-service.ts";
import { InputError, record, required } from "../../business/services/service-context.ts";

type Dependencies = {
  getUser(): Promise<{ userId: string } | null>;
  getService(): BongService | null;
  logError(error: unknown): void;
};

export function createBongPost({ getUser, getService, logError }: Dependencies) {
  return async function POST(request: Request): Promise<Response> {
    const user = await getUser();
    if (!user) return Response.json({ error: "Cần đăng nhập ChatGPT" }, { status: 401, headers: { "cache-control": "no-store" } });
    const headers = { "cache-control": "no-store", "x-bong-user-id": user.userId };
    const expectedUser = request.headers.get("x-bong-expected-user-id");
    if (expectedUser !== null && expectedUser !== user.userId) {
      return Response.json({ error: "Tài khoản đã thay đổi. Vui lòng tải lại trang." }, { status: 409, headers });
    }
    const service = getService();
    if (!service) return Response.json({ error: "Dữ liệu chưa được cấu hình" }, { status: 503, headers });
    try {
      const body = record(await request.json());
      const action = required(body, "action", 100);
      const data = body.data == null ? {} : record(body.data);
      return Response.json({ data: await service.execute(user.userId, action, data) }, { headers });
    } catch (error) {
      if (error instanceof InputError) return Response.json({ error: error.message }, { status: error.status, headers });
      logError(error);
      return Response.json({ error: "Không thể xử lý lúc này. Vui lòng thử lại." }, { status: 500, headers });
    }
  };
}
