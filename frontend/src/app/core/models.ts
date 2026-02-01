export type Id = string;

export interface Category {
  id: Id;
  name: string;
  weeklyLimitCents: number;
  color: string; // hex
}

export interface SpendTxn {
  id: Id;
  ts: number; // ms
  categoryId: Id;
  amountCents: number;
  note?: string;
}

export interface BudgetState {
  version: 1;
  weekStartTs: number; // ms
  categories: Category[];
  txns: SpendTxn[];
}

export interface ChallengeConfig {
  version: 1;
  title: string;
  type: 'no-spend-days' | 'weekly-cap';
  targetNoSpendDays?: number; // in current week
  weeklyCapCents?: number;
}
