import type { StudentDraft } from '../domain/student-form.ts'

export type StudentRate = { id: string, effectiveFrom: string, rateVndPerHour: number }
export type WeeklyRule = { id: string, studentId: string, weekday: number, time: string, minutes: number, mode: 'online' | 'in_person', startDate: string, endDate: string | null }
export type WeeklyRuleDraft = Omit<WeeklyRule, 'id' | 'endDate'>
export type WeeklyRulesDraft = Omit<WeeklyRuleDraft, 'weekday'> & { weekdays: number[] }
export type StudentRecord = { id: string, name: string, contact: string | null, notes: string | null, rates: StudentRate[], weeklyRules: WeeklyRule[] }

export type StudentsGateway = {
  list: () => Promise<StudentRecord[]>
  create: (draft: StudentDraft & { contact: string, notes: string }) => Promise<void>
  update: (id: string, details: { name: string, contact: string, notes: string }) => Promise<void>
  addRate: (id: string, effectiveFrom: string, rateVndPerHour: number) => Promise<void>
  addWeeklyRule: (draft: WeeklyRuleDraft) => Promise<void>
  addWeeklyRules: (draft: WeeklyRulesDraft) => Promise<void>
  stopWeeklyRule: (ruleId: string, stopFrom: string) => Promise<void>
  stopWeeklyRules: (studentId: string, stopFrom: string) => Promise<void>
}
