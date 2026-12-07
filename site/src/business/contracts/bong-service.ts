export type ActionData = Record<string, unknown>;

export interface BongService {
  execute(userId: string, action: string, data: ActionData): Promise<unknown>;
}
