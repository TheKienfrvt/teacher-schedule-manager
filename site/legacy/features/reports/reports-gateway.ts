import type { MonthlySnapshot } from '../../domain/monthly-snapshot'

export type PaymentDraft = { studentId: string, period: string, kind: 'received' | 'refund', amountVnd: number, paidOn: string, method: string | null, note: string | null }
export type ReportsGateway = {
  monthly: (period: string) => Promise<MonthlySnapshot>
  addPayment: (draft: PaymentDraft) => Promise<void>
  exportBackup: () => Promise<unknown>
}
