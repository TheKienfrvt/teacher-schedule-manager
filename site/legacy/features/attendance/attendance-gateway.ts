
export type AttendanceStatus = 'scheduled' | 'completed' | 'absent' | 'cancelled'
export type Adjustment = { id: string, amountVnd: number, reason: string, createdAt: string, kind: 'manual' | 'correction' }
export type AttendanceRecord = {
  id: string, studentId: string, status: AttendanceStatus,
  actualStartAt: string | null, actualMinutes: number | null,
  rateSnapshotVndPerHour: number | null, chargeVnd: number,
  makeupForId: string | null, adjustments: Adjustment[],
}
export type MissedAttendance = { id: string, studentId: string, plannedStartAt: string }
export type FinalizeDraft = {
  sessionId: string, studentId: string, status: 'completed' | 'absent' | 'cancelled',
  actualStartAt: string | null, actualMinutes: number | null,
  overrideRateVndPerHour: number | null, overrideReason: string | null,
  makeupForId: string | null,
}
export type RevisionDraft = {
  sessionStudentId: string, status: 'completed' | 'absent' | 'cancelled',
  actualStartAt: string | null, actualMinutes: number | null,
  overrideRateVndPerHour: number | null, reason: string,
}
export type AttendanceGateway = {
  listForSession: (sessionId: string) => Promise<AttendanceRecord[]>
  listMissed: () => Promise<MissedAttendance[]>
  finalize: (draft: FinalizeDraft) => Promise<void>
  revise: (draft: RevisionDraft) => Promise<void>
  clear: (sessionStudentId: string) => Promise<void>
  addAdjustment: (studentId: string, sessionStudentId: string, amountVnd: number, reason: string) => Promise<void>
  summary: (selectedDate: string, studentId: string) => Promise<{ month: { lessons: number, minutes: number, amountVnd: number }, throughDate: { lessons: number, minutes: number, amountVnd: number } }>
}

