import { Injectable, computed, signal } from '@angular/core';
import { BudgetState, Category, SpendTxn } from './models';
import { StorageService } from './storage.service';
import { endOfWeekUtc, startOfWeekUtc } from './date.util';
import { id } from './ids';

const KEY = 'budgetpulse.v1';

function defaultCategories(): Category[] {
  return [
    { id: 'cat_groceries', name: 'Groceries', weeklyLimitCents: 12000, color: '#2F855A' },
    { id: 'cat_eatingout', name: 'Eating out', weeklyLimitCents: 8000, color: '#2B6CB0' },
    { id: 'cat_transport', name: 'Transport', weeklyLimitCents: 5000, color: '#805AD5' },
    { id: 'cat_fun', name: 'Fun', weeklyLimitCents: 6000, color: '#D69E2E' },
    { id: 'cat_other', name: 'Other', weeklyLimitCents: 4000, color: '#718096' }
  ];
}

function newState(now = Date.now()): BudgetState {
  return {
    version: 1,
    weekStartTs: startOfWeekUtc(now),
    categories: defaultCategories(),
    txns: []
  };
}

@Injectable({ providedIn: 'root' })
export class BudgetService {
  private readonly stateSig = signal<BudgetState>(newState());

  readonly state = computed(() => this.stateSig());
  readonly weekStartTs = computed(() => this.stateSig().weekStartTs);
  readonly weekEndTs = computed(() => endOfWeekUtc(this.stateSig().weekStartTs));
  readonly categories = computed(() => this.stateSig().categories);
  readonly txns = computed(() => this.stateSig().txns);

  constructor(private storage: StorageService) {
    const loaded = this.storage.getJson<BudgetState>(KEY);
    if (loaded?.version === 1) {
      this.stateSig.set(loaded);
    } else {
      this.persist();
    }
    this.rolloverIfNeeded();
  }

  rolloverIfNeeded(now = Date.now()): void {
    const cur = this.stateSig();
    const start = startOfWeekUtc(now);
    if (cur.weekStartTs !== start) {
      // Start a new week but keep categories; keep history txns for export, but visually scope to this week.
      this.stateSig.set({ ...cur, weekStartTs: start });
      this.persist();
    }
  }

  txnsInWeek(): SpendTxn[] {
    const { weekStartTs, txns } = this.stateSig();
    const end = endOfWeekUtc(weekStartTs);
    return txns.filter(t => t.ts >= weekStartTs && t.ts < end).sort((a, b) => b.ts - a.ts);
  }

  spentByCategoryInWeek(): Record<string, number> {
    const spent: Record<string, number> = {};
    for (const c of this.stateSig().categories) spent[c.id] = 0;
    for (const t of this.txnsInWeek()) spent[t.categoryId] = (spent[t.categoryId] ?? 0) + t.amountCents;
    return spent;
  }

  totalSpentInWeek(): number {
    return this.txnsInWeek().reduce((sum, t) => sum + t.amountCents, 0);
  }

  addSpend(input: { categoryId: string; amountCents: number; note?: string; ts?: number }): void {
    const cur = this.stateSig();
    const txn: SpendTxn = {
      id: id('txn'),
      ts: input.ts ?? Date.now(),
      categoryId: input.categoryId,
      amountCents: Math.max(0, Math.round(input.amountCents)),
      note: input.note?.slice(0, 120)
    };
    this.stateSig.set({ ...cur, txns: [txn, ...cur.txns] });
    this.persist();
  }

  deleteTxn(idToDelete: string): void {
    const cur = this.stateSig();
    this.stateSig.set({ ...cur, txns: cur.txns.filter(t => t.id !== idToDelete) });
    this.persist();
  }

  updateCategory(cat: Category): void {
    const cur = this.stateSig();
    const categories = cur.categories.map(c => (c.id === cat.id ? { ...cat } : c));
    this.stateSig.set({ ...cur, categories });
    this.persist();
  }

  resetWeek(now = Date.now()): void {
    const cur = this.stateSig();
    const weekStartTs = startOfWeekUtc(now);
    this.stateSig.set({ ...cur, weekStartTs });
    this.persist();
  }

  exportJson(): string {
    return JSON.stringify(this.stateSig(), null, 2);
  }

  importJson(raw: string): { ok: true } | { ok: false; error: string } {
    try {
      const parsed = JSON.parse(raw) as BudgetState;
      if (!parsed || parsed.version !== 1) return { ok: false, error: 'Unsupported file format.' };
      if (!Array.isArray(parsed.categories) || !Array.isArray(parsed.txns)) return { ok: false, error: 'Invalid file.' };
      this.stateSig.set(parsed);
      this.persist();
      this.rolloverIfNeeded();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON.' };
    }
  }

  private persist(): void {
    this.storage.setJson(KEY, this.stateSig());
  }
}
