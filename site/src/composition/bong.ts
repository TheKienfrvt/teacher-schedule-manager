import { createD1BongRepository } from "../data-access/d1/bong-repository.ts";
import { executeAction } from "../business/services/bong-service.ts";
import type { BongService } from "../business/contracts/bong-service.ts";

export function createBongService(database: D1Database): BongService {
  const repository = createD1BongRepository(database);
  return { execute: (userId, action, data) => executeAction(repository, userId, action, data) };
}
