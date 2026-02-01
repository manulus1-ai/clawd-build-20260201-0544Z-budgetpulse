import { NgIf } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BudgetService } from '../core/budget.service';

@Component({
  standalone: true,
  imports: [NgIf],
  template: `
  <section class="card set">
    <h1 class="h1">Settings</h1>
    <p class="p">Local‑first. Export any time.</p>

    <div class="grid" style="gap:12px;margin-top:12px;">
      <div class="card box">
        <div class="box__title">Export</div>
        <div class="box__sub">Downloads a JSON file with categories and entries.</div>
        <button class="btn" (click)="download()">Download budgetpulse.json</button>
      </div>

      <div class="card box">
        <div class="box__title">Import</div>
        <div class="box__sub">Paste JSON exported from BudgetPulse.</div>
        <textarea class="input" rows="8" [value]="importText()" (input)="importText.set($any($event.target).value)" placeholder="{ ... }"></textarea>
        <div class="row" style="justify-content:space-between;">
          <button class="btn btn--primary" (click)="doImport()">Import</button>
          <div class="msg" *ngIf="message()">{{ message() }}</div>
        </div>
      </div>

      <div class="note">
        <b>Privacy:</b> everything is stored in your browser’s localStorage.
      </div>
    </div>
  </section>
  `,
  styles: [
    `.set{padding:16px;max-width:760px;margin:0 auto;}
     .box{padding:14px;border-radius:18px;border:1px solid rgba(26,32,44,.10);background:#fff;}
     .box__title{font-weight:900;}
     .box__sub{font-size:12px;color:var(--muted);margin:6px 0 10px;}
     .msg{font-size:12px;color:var(--muted);} 
     .note{font-size:12px;color:var(--muted);} 
    `
  ]
})
export class SettingsPage {
  private readonly budget = inject(BudgetService);

  readonly importText = signal('');
  readonly message = signal('');

  download(): void {
    const blob = new Blob([this.budget.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'budgetpulse.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  doImport(): void {
    const res = this.budget.importJson(this.importText());
    this.message.set(res.ok ? 'Imported.' : res.error);
  }
}
