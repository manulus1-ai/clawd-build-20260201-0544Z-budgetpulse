import { NgIf } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { BudgetService } from '../core/budget.service';
import { clamp, formatMoney } from '../core/date.util';
import { ChallengeConfig } from '../core/models';
import { ShareService } from '../core/share.service';

@Component({
  standalone: true,
  imports: [NgIf],
  template: `
  <section class="card ch">
    <div class="row" style="justify-content:space-between; align-items:flex-start;">
      <div>
        <h1 class="h1">Challenge</h1>
        <p class="p">A friendly game you can share with friends.</p>
      </div>
      <button class="btn" (click)="copyShare()">Copy share link</button>
    </div>

    <div class="ch__modes">
      <button class="mode" [class.is-active]="mode()==='no-spend-days'" (click)="mode.set('no-spend-days')">No‑spend days</button>
      <button class="mode" [class.is-active]="mode()==='weekly-cap'" (click)="mode.set('weekly-cap')">Weekly cap</button>
    </div>

    <div class="grid" style="gap:10px;">
      <div class="tile">
        <div class="tile__label">Title</div>
        <input class="input" [value]="title()" (input)="title.set($any($event.target).value)" />
      </div>

      <div class="tile" *ngIf="mode()==='no-spend-days'">
        <div class="tile__label">Target no‑spend days (this week)</div>
        <input class="input" inputmode="numeric" [value]="targetNoSpendDays().toString()" (input)="onNoSpend($any($event.target).value)" />
      </div>

      <div class="tile" *ngIf="mode()==='weekly-cap'">
        <div class="tile__label">Weekly cap</div>
        <input class="input" inputmode="decimal" [value]="weeklyCapText()" (input)="weeklyCapText.set($any($event.target).value)" />
        <div class="tile__hint">This is separate from category limits; it’s a simple shared goal.</div>
      </div>

      <div class="card ch__status">
        <div class="ch__ring" [style.background]="ringBg()">
          <div class="ch__ringInner">
            <div class="ch__ringTitle">{{ title() }}</div>
            <div class="ch__ringValue">{{ statusLine() }}</div>
            <div class="ch__ringSub">Share link encodes settings (no account).</div>
          </div>
        </div>
      </div>

      <div class="ch__note">
        If you open a shared link, we’ll prefill the settings. Your spending stays local on your device.
      </div>
    </div>
  </section>
  `,
  styles: [
    `.ch{padding:16px;max-width:760px;margin:0 auto;}
     .ch__modes{display:flex;gap:10px;margin:12px 0;} 
     .mode{border:1px solid rgba(26,32,44,.12);background:rgba(247,250,252,.6);border-radius:999px;padding:10px 12px;cursor:pointer;}
     .mode.is-active{background:rgba(43,108,176,.10);border-color:rgba(43,108,176,.30);} 

     .tile{padding:12px;border-radius:16px;background:#fff;border:1px solid rgba(26,32,44,.10);} 
     .tile__label{font-size:12px;color:var(--muted);margin-bottom:8px;} 
     .tile__hint{font-size:12px;color:var(--muted);margin-top:6px;} 

     .ch__status{padding:14px;border-radius:18px;border:1px solid rgba(26,32,44,.10);background:rgba(247,250,252,.4);} 
     .ch__ring{width:min(360px, 92%);aspect-ratio:1;border-radius:999px;margin:0 auto;display:flex;align-items:center;justify-content:center;border:1px solid rgba(26,32,44,.10);box-shadow:0 18px 45px rgba(0,0,0,.10) inset, 0 18px 45px rgba(0,0,0,.08);} 
     .ch__ringInner{width:74%;aspect-ratio:1;border-radius:999px;background:rgba(255,255,255,.75);border:1px solid rgba(26,32,44,.10);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px;} 
     .ch__ringTitle{font-weight:900;letter-spacing:-.02em;} 
     .ch__ringValue{margin-top:6px;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;} 
     .ch__ringSub{margin-top:6px;font-size:12px;color:var(--muted);} 
     .ch__note{font-size:12px;color:var(--muted);margin-top:10px;} 
    `
  ]
})
export class ChallengePage {
  private readonly route = inject(ActivatedRoute);
  private readonly share = inject(ShareService);
  private readonly budget = inject(BudgetService);

  readonly mode = signal<ChallengeConfig['type']>('no-spend-days');
  readonly title = signal('No‑spend week');
  readonly targetNoSpendDays = signal(4);
  readonly weeklyCapText = signal('');

  readonly weeklyCapCents = computed(() => {
    const raw = this.weeklyCapText().trim().replace('$', '').replace(',', '.');
    if (!raw) return 0;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.round(n * 100);
  });

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('c');
    if (token) {
      const cfg = this.share.decodeChallenge(token);
      if (cfg) {
        this.mode.set(cfg.type);
        this.title.set(cfg.title);
        if (cfg.type === 'no-spend-days') this.targetNoSpendDays.set(cfg.targetNoSpendDays ?? 4);
        if (cfg.type === 'weekly-cap' && cfg.weeklyCapCents) this.weeklyCapText.set(String((cfg.weeklyCapCents / 100).toFixed(0)));
      }
    }
  }

  onNoSpend(v: string): void {
    const n = Math.max(0, Math.min(7, Math.floor(Number(v))));
    if (!Number.isFinite(n)) return;
    this.targetNoSpendDays.set(n);
  }

  statusLine(): string {
    const spent = this.budget.totalSpentInWeek();
    if (this.mode() === 'weekly-cap') {
      const cap = this.weeklyCapCents();
      if (cap <= 0) return 'Set a cap';
      const left = cap - spent;
      return left >= 0 ? `${formatMoney(left)} left` : `${formatMoney(-left)} over`;
    }

    // no-spend-days
    const daysWithSpend = new Set(this.budget.txnsInWeek().map(t => new Date(t.ts).toDateString())).size;
    const noSpendDays = clamp(7 - daysWithSpend, 0, 7);
    const target = clamp(this.targetNoSpendDays(), 0, 7);
    if (target === 0) return `${noSpendDays} calm days`; 
    return `${noSpendDays}/${target} no‑spend days`;
  }

  ringBg(): string {
    const spent = this.budget.totalSpentInWeek();
    if (this.mode() === 'weekly-cap') {
      const cap = Math.max(1, this.weeklyCapCents());
      const ratio = clamp(spent / cap, 0, 1.4);
      if (ratio < 0.65) return 'radial-gradient(circle at 30% 25%, rgba(154,230,180,.95) 0%, rgba(99,179,237,.55) 55%, rgba(183,148,244,.45) 100%)';
      if (ratio < 0.95) return 'radial-gradient(circle at 30% 25%, rgba(246,224,94,.92) 0%, rgba(99,179,237,.55) 55%, rgba(183,148,244,.45) 100%)';
      return 'radial-gradient(circle at 30% 25%, rgba(245,101,101,.92) 0%, rgba(99,179,237,.45) 55%, rgba(183,148,244,.40) 100%)';
    }
    return 'radial-gradient(circle at 30% 25%, rgba(183,148,244,.55) 0%, rgba(99,179,237,.55) 55%, rgba(154,230,180,.50) 100%)';
  }

  currentConfig(): ChallengeConfig {
    if (this.mode() === 'weekly-cap') {
      return {
        version: 1,
        title: this.title().trim() || 'Weekly cap',
        type: 'weekly-cap',
        weeklyCapCents: this.weeklyCapCents()
      };
    }
    return {
      version: 1,
      title: this.title().trim() || 'No‑spend week',
      type: 'no-spend-days',
      targetNoSpendDays: this.targetNoSpendDays()
    };
  }

  async copyShare(): Promise<void> {
    const token = this.share.encodeChallenge(this.currentConfig());
    const url = new URL(location.href);
    url.searchParams.set('c', token);
    try {
      await navigator.clipboard.writeText(url.toString());
    } catch {
      prompt('Copy your link:', url.toString());
    }
  }
}
