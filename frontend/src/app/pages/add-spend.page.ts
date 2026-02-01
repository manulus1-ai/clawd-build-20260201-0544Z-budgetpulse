import { NgFor, NgIf } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BudgetService } from '../core/budget.service';
import { formatMoney } from '../core/date.util';

@Component({
  standalone: true,
  imports: [NgFor, NgIf],
  template: `
  <section class="card add">
    <div class="add__head">
      <div>
        <h1 class="h1">One‑tap add</h1>
        <p class="p">Quick entry now. Details later (optional).</p>
      </div>
      <button class="btn" (click)="fillDemo()" title="Demo data">Demo</button>
    </div>

    <div class="grid" style="gap:10px; margin-top:10px;">
      <label class="sr" for="amount">Amount</label>
      <input id="amount" class="input input--big" inputmode="decimal" placeholder="$12.34" [value]="amountText()" (input)="onAmount($any($event.target).value)" />

      <div class="chips" aria-label="Quick categories">
        <button class="chip" *ngFor="let c of categories()" [class.is-active]="c.id===catId()" (click)="catId.set(c.id)">
          <span class="chip__dot" [style.background]="c.color" aria-hidden="true"></span>
          {{ c.name }}
        </button>
      </div>

      <label class="sr" for="note">Note</label>
      <input id="note" class="input" placeholder="Optional note (coffee, train, etc.)" [value]="note()" (input)="note.set($any($event.target).value)" />

      <div class="add__cta">
        <button class="btn btn--primary" (click)="save()" [disabled]="!canSave()">Add spend</button>
        <div class="add__preview" *ngIf="canSave()">Will add <b>{{ formatMoney(amountCents()) }}</b> to <b>{{ catName() }}</b>.</div>
      </div>

      <div class="add__helper">
        Tip: type <span class="kbd">12.50</span> then tap a category.
      </div>
    </div>
  </section>
  `,
  styles: [
    `.add{padding:16px;max-width:680px;margin:0 auto;}
     .add__head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}
     .input--big{font-size:28px;font-weight:800;letter-spacing:-.02em;padding:14px 14px;border-radius:16px;}
     .chips{display:flex;flex-wrap:wrap;gap:8px;}
     .chip{border:1px solid rgba(26,32,44,.12);background:rgba(247,250,252,.6);border-radius:999px;padding:10px 12px;cursor:pointer;display:flex;align-items:center;gap:8px;}
     .chip:hover{background:rgba(0,0,0,.03);} 
     .chip.is-active{background:rgba(43,108,176,.10);border-color:rgba(43,108,176,.30);} 
     .chip__dot{width:10px;height:10px;border-radius:99px;}
     .add__cta{display:flex;flex-direction:column;gap:8px;margin-top:4px;}
     .add__preview{font-size:12px;color:var(--muted);} 
     .add__helper{margin-top:8px;font-size:12px;color:var(--muted);} 
    `
  ]
})
export class AddSpendPage {
  private readonly budget = inject(BudgetService);
  private readonly router = inject(Router);

  formatMoney = formatMoney;

  readonly categories = this.budget.categories;
  readonly catId = signal(this.categories()[0]?.id ?? '');
  readonly amountText = signal('');
  readonly note = signal('');

  readonly amountCents = computed(() => {
    const raw = this.amountText().trim().replace('$', '').replace(',', '.');
    if (!raw) return 0;
    const n = Number(raw);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100);
  });

  readonly canSave = computed(() => this.amountCents() > 0 && !!this.catId());

  onAmount(v: string): void {
    this.amountText.set(v);
  }

  catName(): string {
    return this.categories().find(c => c.id === this.catId())?.name ?? 'Category';
  }

  save(): void {
    if (!this.canSave()) return;
    this.budget.addSpend({
      categoryId: this.catId(),
      amountCents: this.amountCents(),
      note: this.note().trim() || undefined
    });
    this.amountText.set('');
    this.note.set('');
    this.router.navigateByUrl('/dashboard');
  }

  fillDemo(): void {
    const now = Date.now();
    const cats = this.categories();
    const pick = (name: string) => cats.find(c => c.name.toLowerCase().includes(name))?.id ?? cats[0]?.id;
    this.budget.addSpend({ categoryId: pick('gro'), amountCents: 2450, note: 'Groceries', ts: now - 2 * 60 * 60 * 1000 });
    this.budget.addSpend({ categoryId: pick('eat'), amountCents: 1290, note: 'Lunch', ts: now - 6 * 60 * 60 * 1000 });
    this.budget.addSpend({ categoryId: pick('fun'), amountCents: 980, note: 'Movie', ts: now - 26 * 60 * 60 * 1000 });
    this.router.navigateByUrl('/dashboard');
  }
}
