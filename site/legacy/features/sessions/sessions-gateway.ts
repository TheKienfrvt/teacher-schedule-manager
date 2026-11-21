
export type SessionRecord = {
  id: string, startAt: string, minutes: number, mode: 'online' | 'in_person',
  location: string | null, meetingUrl: string | null, notes: string | null,
  studentIds: string[], statuses: string[],
}
export type SessionDraft = Omit<SessionRecord, 'id' | 'statuses'>
export type SessionWindow = { startAt: string, endAt: string }
export type SessionsGateway = {
  list: (window: SessionWindow) => Promise<SessionRecord[]>
  create: (draft: SessionDraft) => Promise<void>
  update: (id: string, draft: SessionDraft) => Promise<void>
  softDelete: (id: string) => Promise<void>
}

