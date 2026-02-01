import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BudgetService } from './core/budget.service';
import { formatMoney } from './core/date.util';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  private readonly budget = inject(BudgetService);

  readonly totalSpent = computed(() => this.budget.totalSpentInWeek());
  readonly weekStart = computed(() => new Date(this.budget.weekStartTs()).toLocaleDateString());
  readonly weekEnd = computed(() => new Date(this.budget.weekEndTs() - 1).toLocaleDateString());

  formatMoney = formatMoney;
}
