import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { BudgetService } from '../core/budget.service';
import { clamp, formatMoney } from '../core/date.util';

@Component({
  standalone: true,
  imports: [NgFor, NgIf, DecimalPipe],
  template: `
  <div class="grid grid-2">
    <section class="card review">
      <div class="row" style="justify-content:space-between; align-items:flex-start;">
        <div>
          <h1 class="h1">Weekly review</h1>
          <p class="p">Small nudges, no shame. Tune limits when reality changes.</p>
        </div>
        <button class="btn" (click)="budget.resetWeek()" title="Start fresh for this week">Reset week</button>
      </div>

      <div class="review__summary">
        <div class="stat">
          <div class="stat__label">Spent</div>
          <div class="stat__value">{{ formatMoney(totalSpent()) }}</div>
        </div>
        <div class="stat">
          <div class="stat__label">Budget</div>
          <div class="stat__value">{{ formatMoney(totalLimit()) }}</div>
        </div>
        <div class="stat">
          <div class="stat__label">Pulse</div>
          <div class="stat__value" [class.is-warn]="ratio()>=0.9 && ratio()<1" [class.is-hot]="ratio()>=1">
            {{ (ratio()*100) | number:'1.0-0' }}%
          </div>
        </div>
      </div>

      <div class="hint" *ngIf="ratio() < 0.7">
        You’re comfortably under plan. Consider lowering one category if you want a tighter game.
      </div>
      <div class="hint" *ngIf="ratio() >= 0.7 && ratio() < 0.95">
        You’re on track. A couple small choices could keep the week calm.
      </div>
      <div class="hint" *ngIf="ratio() >= 0.95 && ratio() < 1">
        You’re close to the edge — maybe pause “nice-to-have” spends for a day.
      </div>
      <div class="hint" *ngIf="ratio() >= 1">
        You’re over budget this week. No guilt: lower the plan or decide what to swap.
      </div>

      <h2 class="review__h2">Categories</h2>
      <div class="cat" *ngFor="let c of categories()">
        <div class="cat__top">
          <div>
            <div class="cat__name">{{ c.name }}</div>
            <div class="cat__meta">{{ formatMoney(spent()[c.id] ?? 0) }} / {{ formatMoney(c.weeklyLimitCents) }}</div>
          </div>
          <div class="cat__pct">{{ pct(c.id) | number:'1.0-0' }}%</div>
        </div>

        <div class="bar" aria-hidden="true"><div class="bar__fill" [style.width.%]="pct(c.id)" [style.background]="c.color"></div></div>

        <div class="edit">
          <label class="edit__label">Weekly limit</label>
          <input class="input" inputmode="decimal" [value]="limitText(c.id)" (input)="onLimit(c.id, $any($event.target).value)" />
        </div>
      </div>
    </section>

    <aside class="card txns">
      <h2 class="txns__title">This week’s entries</h2>
      <div class="txns__empty" *ngIf="txns().length === 0">No entries yet.</div>
      <div class="txn" *ngFor="let t of txns()">
        <div class="txn__main">
          <div class="txn__title">{{ catName(t.categoryId) }}</div>
          <div class="txn__sub">{{ formatTs(t.ts) }}<span *ngIf="t.note"> · {{ t.note }}</span></div>
        </div>
        <div class="txn__right">
          <div class="txn__amt">{{ formatMoney(t.amountCents) }}</div>
          <button class="btn btn--ghost" (click)="budget.deleteTxn(t.id)" title="Delete">✕</button>
        </div>
      </div>
    </aside>
  </div>
  `,
  styles: [
    `.review{padding:16px;}
     .review__summary{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0 10px;}
     .stat{padding:12px;border-radius:16px;background:rgba(247,250,252,.6);border:1px solid rgba(26,32,44,.10);} 
     .stat__label{font-size:12px;color:var(--muted);} 
     .stat__value{font-weight:900;font-variant-numeric:tabular-nums;font-size:18px;margin-top:4px;}
     .stat__value.is-warn{color:#B7791F;} .stat__value.is-hot{color:#C53030;}

     .hint{padding:12px;border-radius:16px;background:rgba(154,230,180,.12);border:1px solid rgba(154,230,180,.28);color:#234E52;}

     .review__h2{margin:16px 0 8px;font-size:14px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;}
     .cat{padding:12px;border-radius:16px;border:1px solid rgba(26,32,44,.10);background:#fff;display:grid;gap:10px;margin-bottom:10px;} 
     .cat__top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
     .cat__name{font-weight:800;} 
     .cat__meta{font-size:12px;color:var(--muted);margin-top:2px;} 
     .cat__pct{font-weight:900;color:var(--muted);} 
     .bar{height:10px;border-radius:99px;background:rgba(0,0,0,.06);overflow:hidden;} 
     .bar__fill{height:100%;border-radius:99px;} 

     .edit{display:flex;align-items:center;justify-content:space-between;gap:12px;} 
     .edit__label{font-size:12px;color:var(--muted);} 

     .txns{padding:16px;}
     .txns__title{margin:0 0 10px;font-size:14px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;} 
     .txns__empty{color:var(--muted);} 

     .txn{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:12px 0;border-top:1px solid rgba(26,32,44,.08);} 
     .txn:first-of-type{border-top:none;} 
     .txn__title{font-weight:800;} 
     .txn__sub{font-size:12px;color:var(--muted);margin-top:2px;} 
     .txn__right{display:flex;align-items:center;gap:10px;} 
     .txn__amt{font-weight:900;font-variant-numeric:tabular-nums;} 
     .btn--ghost{border:none;background:transparent;padding:8px 10px;color:var(--muted);} 
     .btn--ghost:hover{background:rgba(0,0,0,.05);border-radius:12px;}
    `
  ]
})
export class ReviewPage {
  readonly budget = inject(BudgetService);
  formatMoney = formatMoney;

  readonly categories = this.budget.categories;
  readonly spent = computed(() => this.budget.spentByCategoryInWeek());
  readonly txns = computed(() => this.budget.txnsInWeek());
  readonly totalSpent = computed(() => this.budget.totalSpentInWeek());
  readonly totalLimit = computed(() => this.categories().reduce((s, c) => s + c.weeklyLimitCents, 0));
  readonly ratio = computed(() => this.totalSpent() / Math.max(1, this.totalLimit()));

  private readonly draftLimits = signal<Record<string, string>>({});

  pct(catId: string): number {
    const cat = this.categories().find(c => c.id === catId);
    if (!cat) return 0;
    const spent = this.spent()[catId] ?? 0;
    return clamp((spent / Math.max(1, cat.weeklyLimitCents)) * 100, 0, 160);
  }

  limitText(catId: string): string {
    const draft = this.draftLimits()[catId];
    if (draft != null) return draft;
    const cat = this.categories().find(c => c.id === catId);
    return cat ? String((cat.weeklyLimitCents / 100).toFixed(0)) : '';
  }

  onLimit(catId: string, v: string): void {
    this.draftLimits.update(m => ({ ...m, [catId]: v }));
    const n = Number(v.trim().replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return;
    const cat = this.categories().find(c => c.id === catId);
    if (!cat) return;
    this.budget.updateCategory({ ...cat, weeklyLimitCents: Math.round(n * 100) });
  }

  catName(id: string): string {
    return this.categories().find(c => c.id === id)?.name ?? 'Unknown';
  }

  formatTs(ts: number): string {
    return new Date(ts).toLocaleString();
  }
}
