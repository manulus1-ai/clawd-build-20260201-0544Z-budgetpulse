import { Component, computed, inject } from '@angular/core';
import { DecimalPipe, NgFor, NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BudgetService } from '../core/budget.service';
import { clamp, formatMoney } from '../core/date.util';

@Component({
  standalone: true,
  imports: [RouterLink, NgFor, NgIf, DecimalPipe],
  template: `
  <div class="grid grid-2">
    <section class="card hero">
      <div class="hero__top">
        <div>
          <h1 class="h1">Your budget, in real time</h1>
          <p class="p">A calm pulse, not a scolding.</p>
        </div>
        <a class="btn btn--primary" routerLink="/add">One‑tap add</a>
      </div>

      <div class="hero__meter" aria-label="Overall budget pulse">
        <div class="pulse" [style.background]="pulseBg()">
          <div class="pulse__inner">
            <div class="pulse__label">This week</div>
            <div class="pulse__value">{{ formatMoney(totalSpent()) }}</div>
            <div class="pulse__sub">across {{ categories().length }} categories</div>
          </div>
        </div>
        <div class="hero__meterHint">
          <span class="dot dot--good"></span> calm ·
          <span class="dot dot--warn"></span> close ·
          <span class="dot dot--hot"></span> over
        </div>
      </div>

      <div class="hero__list">
        <div class="cat" *ngFor="let c of categories()">
          <div class="cat__left">
            <div class="cat__name">{{ c.name }}</div>
            <div class="cat__meta">{{ formatMoney(spent()[c.id] ?? 0) }} / {{ formatMoney(c.weeklyLimitCents) }}</div>
          </div>
          <div class="cat__right">
            <div class="bar" aria-hidden="true">
              <div class="bar__fill" [style.width.%]="pct(c.id)" [style.background]="c.color"></div>
            </div>
            <div class="cat__pct">{{ pct(c.id) | number:'1.0-0' }}%</div>
          </div>
        </div>
      </div>
    </section>

    <aside class="card side">
      <h2 class="side__title">Recent</h2>
      <div class="side__empty" *ngIf="recent().length === 0">
        <div class="side__emptyIcon" aria-hidden="true">＋</div>
        <div>
          <div class="side__emptyTitle">Add your first spend</div>
          <div class="side__emptySub">It takes ~3 seconds.</div>
        </div>
      </div>

      <div class="txn" *ngFor="let t of recent()">
        <div class="txn__main">
          <div class="txn__title">{{ catName(t.categoryId) }}</div>
          <div class="txn__sub">{{ formatTs(t.ts) }}<span *ngIf="t.note"> · {{ t.note }}</span></div>
        </div>
        <div class="txn__amt">{{ formatMoney(t.amountCents) }}</div>
      </div>

      <div class="side__actions">
        <a routerLink="/review" class="btn">Open weekly review</a>
        <a routerLink="/challenge" class="btn">Try a no‑spend challenge</a>
      </div>
    </aside>
  </div>
  `,
  styles: [
    `.hero{padding:16px;}
     .hero__top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;}
     .hero__meter{display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 6px 14px;}
     .pulse{width:min(320px, 92%);aspect-ratio:1;border-radius:999px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(26,32,44,.10);box-shadow:0 18px 45px rgba(0,0,0,.10) inset, 0 18px 45px rgba(0,0,0,.08);}
     .pulse__inner{width:72%;aspect-ratio:1;border-radius:999px;background:rgba(255,255,255,.75);backdrop-filter: blur(8px);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;border:1px solid rgba(26,32,44,.10);}
     .pulse__label{font-size:12px;color:var(--muted);} 
     .pulse__value{font-size:28px;font-weight:800;letter-spacing:-.03em;margin-top:4px;} 
     .pulse__sub{font-size:12px;color:var(--muted);margin-top:2px;}
     .hero__meterHint{font-size:12px;color:var(--muted);} 
     .dot{display:inline-block;width:10px;height:10px;border-radius:99px;margin:0 4px -1px 0;} 
     .dot--good{background:#38A169;} .dot--warn{background:#D69E2E;} .dot--hot{background:#E53E3E;}

     .hero__list{display:grid;gap:10px;margin-top:6px;}
     .cat{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 12px;border-radius:16px;border:1px solid rgba(26,32,44,.10);background:rgba(247,250,252,.6);} 
     .cat__name{font-weight:700;} 
     .cat__meta{font-size:12px;color:var(--muted);margin-top:2px;} 
     .cat__right{display:flex;align-items:center;gap:10px;}
     .bar{width:110px;height:10px;border-radius:99px;background:rgba(0,0,0,.06);overflow:hidden;} 
     .bar__fill{height:100%;border-radius:99px;} 
     .cat__pct{min-width:44px;text-align:right;font-variant-numeric:tabular-nums;color:var(--muted);} 

     .side{padding:16px;}
     .side__title{margin:0 0 10px;font-size:14px;color:var(--muted);text-transform:uppercase;letter-spacing:.08em;} 
     .side__empty{display:flex;align-items:center;gap:12px;padding:14px;border-radius:16px;background:rgba(99,179,237,.10);border:1px solid rgba(99,179,237,.20);margin-bottom:12px;} 
     .side__emptyIcon{width:40px;height:40px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.7);border:1px solid rgba(26,32,44,.10);font-size:20px;} 
     .side__emptyTitle{font-weight:700;} 
     .side__emptySub{font-size:12px;color:var(--muted);} 

     .txn{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid rgba(26,32,44,.08);} 
     .txn:first-of-type{border-top:none;} 
     .txn__title{font-weight:700;} 
     .txn__sub{font-size:12px;color:var(--muted);margin-top:2px;} 
     .txn__amt{font-weight:800;font-variant-numeric:tabular-nums;} 

     .side__actions{display:grid;gap:10px;margin-top:14px;}
    `
  ]
})
export class DashboardPage {
  private readonly budget = inject(BudgetService);

  formatMoney = formatMoney;

  readonly categories = this.budget.categories;
  readonly spent = computed(() => this.budget.spentByCategoryInWeek());
  readonly totalSpent = computed(() => this.budget.totalSpentInWeek());
  readonly totalLimit = computed(() => this.categories().reduce((s, c) => s + c.weeklyLimitCents, 0));

  readonly recent = computed(() => this.budget.txnsInWeek().slice(0, 7));

  pct(catId: string): number {
    const cat = this.categories().find(c => c.id === catId);
    if (!cat) return 0;
    const spent = this.spent()[catId] ?? 0;
    return clamp((spent / Math.max(1, cat.weeklyLimitCents)) * 100, 0, 160);
  }

  pulseBg(): string {
    const ratio = this.totalSpent() / Math.max(1, this.totalLimit());
    // Calm palette: green → blue → amber → red.
    const t = clamp(ratio, 0, 1.2);
    if (t < 0.65) return 'radial-gradient(circle at 30% 25%, rgba(154,230,180,.95) 0%, rgba(99,179,237,.60) 55%, rgba(183,148,244,.45) 100%)';
    if (t < 0.90) return 'radial-gradient(circle at 30% 25%, rgba(246,224,94,.92) 0%, rgba(99,179,237,.60) 55%, rgba(183,148,244,.45) 100%)';
    if (t < 1.00) return 'radial-gradient(circle at 30% 25%, rgba(237,137,54,.92) 0%, rgba(99,179,237,.55) 55%, rgba(183,148,244,.45) 100%)';
    return 'radial-gradient(circle at 30% 25%, rgba(245,101,101,.92) 0%, rgba(99,179,237,.45) 55%, rgba(183,148,244,.40) 100%)';
  }

  catName(id: string): string {
    return this.categories().find(c => c.id === id)?.name ?? 'Unknown';
  }

  formatTs(ts: number): string {
    return new Date(ts).toLocaleString();
  }
}
