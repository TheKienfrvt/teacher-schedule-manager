import type { BongRepository } from "../contracts/bong-repository.ts";
export type { ActionData as Data } from "../contracts/bong-service.ts";
import type { ActionData as Data } from "../contracts/bong-service.ts";
export class InputError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}
export function fail(message: string, status = 400): never { throw new InputError(message, status); }
export const id = () => crypto.randomUUID();
export const now = () => new Date().toISOString();
export const record = (value: unknown): Data => value && typeof value === "object" && !Array.isArray(value) ? value as Data : fail("Dữ liệu không hợp lệ");
export const str = (data: Data, key: string, max = 2000): string => typeof data[key] === "string" && (data[key] as string).trim().length <= max ? (data[key] as string).trim() : fail(`${key} không hợp lệ`);
export const required = (data: Data, key: string, max = 2000): string => str(data, key, max) || fail(`${key} không được để trống`);
export const optional = (data: Data, key: string, max = 2000): string | null => data[key] == null ? null : str(data, key, max) || null;
export const int = (data: Data, key: string, min: number, max = Number.MAX_SAFE_INTEGER): number => Number.isSafeInteger(data[key]) && Number(data[key]) >= min && Number(data[key]) <= max ? Number(data[key]) : fail(`${key} không hợp lệ`);
export const nullableInt = (data: Data, key: string, min: number, max = Number.MAX_SAFE_INTEGER): number | null => data[key] == null ? null : int(data, key, min, max);
export const instant = (value: string): string => { const date = new Date(value); return Number.isNaN(date.getTime()) ? fail("Ngày giờ không hợp lệ") : date.toISOString(); };
export const vnDay = (iso: string): string => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
export const period = (iso: string): string => `${vnDay(iso).slice(0, 7)}-01`;
export const validDay = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const stamp = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0, 10) === value;
};
export const dayBefore = (value: string): string => new Date(Date.parse(`${value}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
export const charge = (rate: number, minutes: number): number => { const result = (BigInt(rate) * BigInt(minutes) + 30n) / 60n; return result <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(result) : fail("Số tiền vượt giới hạn an toàn"); };
export const audit = (repository: BongRepository, user: string, type: string, entityId: string, action: string, detail: unknown) => repository.appendAudit(id(), user, type, entityId, action, JSON.stringify(detail), now());
export function requiredRow<T>(row: T | null, message: string): T { if (row === null) throw new InputError(message, 404); return row; }
export const student = async (repository: BongRepository, user: string, studentId: string) => requiredRow(await repository.findStudent(studentId, user), "Không tìm thấy học sinh");
export const session = async (repository: BongRepository, user: string, sessionId: string) => requiredRow(await repository.findSession(sessionId, user), "Không tìm thấy lịch");
export const attendance = async (repository: BongRepository, user: string, rowId: string) => requiredRow(await repository.findAttendance(rowId, user), "Không tìm thấy dòng học");
export const statementsForStudents = async (repository: BongRepository, user: string, studentIds: string[]) => {
  if (studentIds.length === 0 || new Set(studentIds).size !== studentIds.length) fail("Chọn ít nhất một học sinh, không trùng lặp");
  for (const studentId of studentIds) await student(repository, user, studentId);
};
