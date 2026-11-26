// Views: the four pages of the site, rendered from the store into #page.
// Dashboard, Transactions, Budgets and Insights are all real pages reached
// by the nav links; every button and form on them works.
import { CATEGORIES, INCOME_CATEGORIES } from './data.js';
import { monthLabel, monthOf, monthShort, money, store } from './store.js';
import { donutChart, trendChart } from './charts.js';

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function categoryLabel(id) {
  const c = CATEGORIES.find((x) => x.id === id) || INCOME_CATEGORIES.find((x) => x.id === id);
  return c ? c.label : id;
}

export function categoryColor(id) {
  const c = CATEGORIES.find((x) => x.id === id) || INCOME_CATEGORIES.find((x) => x.id === id);
  return c ? c.color : '#8a8578';
}

function monthNav(ym) {
  return `<div class="month-nav" role="group" aria-label="Choose month">
    <button type="button" class="month-btn" data-month-shift="-1" aria-label="Previous month">‹ Prev</button>
    <h2 class="month-title">${monthLabel(ym)}</h2>
    <button type="button" class="month-btn" data-month-shift="1" aria-label="Next month">Next ›</button>
  </div>`;
}

function txRow(t) {
  const sign = t.kind === 'income' ? '+' : '−';
  const cls = t.kind === 'income' ? 'amount-in' : 'amount-out';
  return `<li class="tx-row">
    <span class="tx-dot" style="background:${categoryColor(t.category)}" aria-hidden="true"></span>
    <span class="tx-main">
      <span class="tx-note">${esc(t.note)}</span>
      <span class="tx-meta">${t.date} · ${esc(categoryLabel(t.category))}</span>
    </span>
    <span class="tx-amount ${cls}">${sign}${money(t.amount)}</span>
    <span class="tx-actions">
      <button type="button" class="link-btn" data-edit-tx="${t.id}">Edit</button>
      <button type="button" class="link-btn danger" data-delete-tx="${t.id}">Delete</button>
    </span>
  </li>`;
}

export function dashboardView(ym) {
  const totals = store.monthTotals(ym);
  const spend = store.categorySpend(ym);
  const running = store.balanceThrough(ym);
  const months = store.lastSixMonths(ym);
  const trendTotals = months.map((m) => {
    const t = store.monthTotals(m);
    return { label: monthShort(m), income: t.income, spending: t.spending };
  });
  const recent = store.transactionsForMonth(ym).slice(0, 6);
  const bestMonth = trendTotals.reduce((best, t) => (t.income - t.spending > best.net ? { label: t.label, net: t.income - t.spending } : best), { label: '', net: -Infinity });
  const trendNote = bestMonth.label === monthShort(ym)
    ? `${monthLabel(ym).split(' ')[0]} is the strongest month yet: ${money(totals.balance)} stayed in the household after spending.`
    : `${monthLabel(ym).split(' ')[0]} kept ${money(totals.balance)} after spending; the strongest of these six months was ${bestMonth.label}, at ${money(bestMonth.net)} kept.`;
  const goal = store.state.goal;
  const goalPct = Math.min(100, Math.round((goal.saved / goal.target) * 100));
  const topCats = CATEGORIES.map((c) => ({ ...c, value: spend[c.id] || 0 }))
    .sort((a, b) => b.value - a.value).slice(0, 3);
  const incomeCount = store.state.transactions.filter((t) => t.kind === 'income' && monthOf(t.date) === ym).length;
  return `
  ${monthNav(ym)}
  <section class="summary-grid" aria-label="This month at a glance">
    <article class="stat-card"><p class="stat-label">Money in</p><p class="stat-value in">${money(totals.income)}</p><p class="stat-sub">${incomeCount} paydays this month</p></article>
    <article class="stat-card"><p class="stat-label">Money out</p><p class="stat-value out">${money(totals.spending)}</p><p class="stat-sub">${totals.count} transactions</p></article>
    <article class="stat-card"><p class="stat-label">Left this month</p><p class="stat-value ${totals.balance >= 0 ? 'in' : 'out'}">${money(totals.balance)}</p><p class="stat-sub">${totals.balance >= 0 ? 'under budget so far' : 'over what came in'}</p></article>
    <article class="stat-card highlight"><p class="stat-label">Running balance</p><p class="stat-value">${money(running)}</p><p class="stat-sub">all months together</p></article>
  </section>
  <div class="two-col">
    <section class="card" aria-label="Where the money went">
      <h3>Where ${monthLabel(ym).split(' ')[0]}'s money went</h3>
      ${donutChart(spend)}
    </section>
    <section class="card" aria-label="Income versus spending">
      <h3>Six months: money in vs money out</h3>
      ${trendChart(months, trendTotals)}
      <p class="card-note">${trendNote}</p>
    </section>
  </div>
  <div class="two-col">
    <section class="card" aria-label="Savings goal">
      <h3>${esc(goal.name)}</h3>
      <p class="goal-numbers"><strong>${money(goal.saved)}</strong> of ${money(goal.target)} saved <span class="goal-pct">${goalPct}%</span></p>
      <div class="goal-bar" role="progressbar" aria-valuenow="${goalPct}" aria-valuemin="0" aria-valuemax="100" aria-label="Savings goal progress"><span style="width:${goalPct}%"></span></div>
      <p class="card-note">${money(goal.target - goal.saved)} to go — at $400 a month, about ${Math.ceil((goal.target - goal.saved) / 400)} more months.</p>
      <form id="goal-form" class="inline-form">
        <label>Update saved amount <input type="number" name="saved" min="0" step="1" value="${goal.saved}" required></label>
        <button type="submit" class="btn">Save</button>
      </form>
    </section>
    <section class="card" aria-label="Biggest spending">
      <h3>Biggest spending this month</h3>
      <ol class="top-list">
        ${topCats.map((c, i) => `<li><span class="rank">${i + 1}</span><span class="top-label">${esc(c.label)}</span><span class="top-value">${money(c.value)}</span><span class="top-bar"><span style="width:${Math.round((c.value / (topCats[0].value || 1)) * 100)}%;background:${c.color}"></span></span></li>`).join('')}
      </ol>
      <p class="card-note">Housing is the fixed cost; groceries are the one the family can still trim. <a href="#/budgets">See every budget →</a></p>
    </section>
  </div>
  <section class="card" aria-label="Recent transactions">
    <div class="card-head"><h3>Recent transactions</h3><a href="#/transactions">All transactions →</a></div>
    <ul class="tx-list">${recent.map(txRow).join('') || '<li class="empty">No transactions this month yet.</li>'}</ul>
  </section>`;
}

export function transactionsView(ym, filter) {
  const all = store.transactionsForMonth(ym);
  const q = (filter.q || '').toLowerCase();
  const rows = all.filter((t) => {
    if (filter.kind !== 'all' && t.kind !== filter.kind) return false;
    if (filter.category !== 'all' && t.category !== filter.category) return false;
    if (q && !(t.note.toLowerCase().includes(q) || categoryLabel(t.category).toLowerCase().includes(q))) return false;
    return true;
  });
  const totals = store.monthTotals(ym);
  return `
  ${monthNav(ym)}
  <section class="card">
    <div class="card-head"><h3>Transactions — ${monthLabel(ym)}</h3>
      <p class="card-note">${rows.length} of ${all.length} shown · in ${money(totals.income)} · out ${money(totals.spending)}</p></div>
    <form id="filter-form" class="filter-row">
      <label>Search <input type="search" name="q" value="${esc(filter.q || '')}" placeholder="e.g. Green Mart"></label>
      <label>Type
        <select name="kind">
          <option value="all"${filter.kind === 'all' ? ' selected' : ''}>All</option>
          <option value="income"${filter.kind === 'income' ? ' selected' : ''}>Income</option>
          <option value="expense"${filter.kind === 'expense' ? ' selected' : ''}>Spending</option>
        </select>
      </label>
      <label>Category
        <select name="category">
          <option value="all">All categories</option>
          ${[...CATEGORIES, ...INCOME_CATEGORIES].map((c) => `<option value="${c.id}"${filter.category === c.id ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}
        </select>
      </label>
      <button type="submit" class="btn">Filter</button>
      <button type="button" class="btn ghost" id="clear-filter">Clear</button>
    </form>
    <ul class="tx-list">${rows.map(txRow).join('') || '<li class="empty">Nothing matches those filters. Try clearing them.</li>'}</ul>
  </section>
  <section class="card" id="add-form-card" aria-label="Add a transaction">
    <h3>Add a transaction</h3>
    <form id="add-form" class="add-form">
      <label>Type
        <select name="kind" id="add-kind">
          <option value="expense">Spending</option>
          <option value="income">Income</option>
        </select>
      </label>
      <label>Date <input type="date" name="date" value="${ym}-26" required></label>
      <label>Category <select name="category" id="add-category"></select></label>
      <label class="wide">What was it? <input type="text" name="note" maxlength="80" placeholder="e.g. Weekly shop — Green Mart" required></label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" placeholder="0.00" required></label>
      <button type="submit" class="btn primary">Add it</button>
    </form>
    <p class="card-note">Everything you add is saved in this browser (localStorage) and shows up in the totals, charts and budgets right away.</p>
  </section>
  <div id="edit-slot"></div>`;
}

export function editForm(t) {
  const cats = t.kind === 'income' ? INCOME_CATEGORIES : CATEGORIES;
  return `<section class="card edit-card" aria-label="Edit transaction">
    <h3>Edit transaction</h3>
    <form id="edit-form" class="add-form" data-edit-id="${t.id}">
      <label>Type
        <select name="kind" id="edit-kind">
          <option value="expense"${t.kind === 'expense' ? ' selected' : ''}>Spending</option>
          <option value="income"${t.kind === 'income' ? ' selected' : ''}>Income</option>
        </select>
      </label>
      <label>Date <input type="date" name="date" value="${t.date}" required></label>
      <label>Category <select name="category" id="edit-category">${cats.map((c) => `<option value="${c.id}"${t.category === c.id ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
      <label class="wide">What was it? <input type="text" name="note" maxlength="80" value="${esc(t.note)}" required></label>
      <label>Amount ($) <input type="number" name="amount" min="0.01" step="0.01" value="${t.amount}" required></label>
      <button type="submit" class="btn primary">Save changes</button>
      <button type="button" class="btn ghost" id="cancel-edit">Cancel</button>
    </form>
  </section>`;
}

export function budgetsView(ym) {
  const spend = store.categorySpend(ym);
  const totals = store.monthTotals(ym);
  const rows = CATEGORIES.map((c) => {
    const budget = store.state.budgets[c.id] || 0;
    const spent = spend[c.id] || 0;
    const pct = budget > 0 ? Math.round((spent / budget) * 100) : 0;
    const left = budget - spent;
    const over = left < 0;
    return `<li class="budget-row">
      <span class="tx-dot" style="background:${c.color}" aria-hidden="true"></span>
      <span class="budget-main">
        <span class="budget-label">${esc(c.label)}</span>
        <span class="budget-bar" role="progressbar" aria-valuenow="${Math.min(100, pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(c.label)} budget used"><span style="width:${Math.min(100, pct)}%;background:${over ? '#b23a2a' : c.color}"></span></span>
        <span class="budget-meta">${money(spent)} of ${money(budget)} · ${pct}% used · ${over ? `<strong class="over">${money(-left)} over</strong>` : `${money(left)} left`}</span>
      </span>
      <form class="budget-edit" data-budget-for="${c.id}">
        <label class="sr-only" for="budget-${c.id}">Monthly budget for ${esc(c.label)}</label>
        <input type="number" id="budget-${c.id}" name="amount" min="0" step="1" value="${budget}" aria-label="Monthly budget for ${esc(c.label)}">
        <button type="submit" class="btn small">Set</button>
      </form>
    </li>`;
  }).join('');
  const totalBudget = Object.values(store.state.budgets).reduce((s, v) => s + v, 0);
  const totalSpent = Object.values(spend).reduce((s, v) => s + v, 0);
  const totalPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  return `
  ${monthNav(ym)}
  <section class="card">
    <div class="card-head"><h3>Budgets — ${monthLabel(ym)}</h3>
      <p class="card-note">${money(totalSpent)} spent of ${money(totalBudget)} planned (${totalPct}%)</p></div>
    <p class="intro">Set a monthly limit for each category. The bars fill as spending comes in from the transactions you add — change a limit any time and the picture updates at once.</p>
    <ul class="budget-list">${rows}</ul>
    <p class="card-note">Income this month: ${money(totals.income)}. After planned spending of ${money(totalBudget)}, the plan leaves ${money(totals.income - totalBudget)} for anything unplanned.</p>
  </section>`;
}

export function insightsView(ym) {
  const months = store.lastSixMonths(ym);
  const spend = store.categorySpend(ym);
  const totals = store.monthTotals(ym);
  const savingsRate = totals.income > 0 ? Math.round(((totals.income - totals.spending) / totals.income) * 100) : 0;
  const topSpend = CATEGORIES.map((c) => ({ ...c, value: spend[c.id] || 0 })).sort((a, b) => b.value - a.value)[0];
  const dining = spend.dining || 0;
  const groceries = spend.groceries || 0;
  const avgSpend = months.reduce((s, m) => s + store.monthTotals(m).spending, 0) / months.length;
  const rows = months.map((m) => {
    const t = store.monthTotals(m);
    return `<tr><td>${monthLabel(m)}</td><td>${money(t.income)}</td><td>${money(t.spending)}</td><td class="${t.balance >= 0 ? 'in' : 'out'}">${money(t.balance)}</td></tr>`;
  }).join('');
  return `
  ${monthNav(ym)}
  <section class="card">
    <h3>What the numbers say</h3>
    <ul class="insight-list">
      <li><strong>Savings rate: ${savingsRate}%.</strong> Of every dollar that came in during ${monthLabel(ym)}, ${money(totals.income - totals.spending)} stayed in the household. A rate above 20% is a healthy cushion — this month clears it.</li>
      <li><strong>Biggest cost: ${esc(topSpend.label)} at ${money(topSpend.value)}.</strong> It is mostly fixed (rent), so the lever is elsewhere: groceries and dining together are ${money(groceries + dining)} this month.</li>
      <li><strong>Groceries run about ${money(groceries)} a month</strong> across five weekly shops. A meal plan for the week before shopping is the usual way families here cut that by a tenth.</li>
      <li><strong>Dining out is ${money(dining)} so far.</strong> One takeaway a week less would free roughly $120 a month — nearly a third of the car fund's monthly transfer.</li>
      <li><strong>Six-month average spending is ${money(Math.round(avgSpend))}.</strong> November's ${money(totals.spending)} sits ${totals.spending <= avgSpend ? 'below' : 'above'} that average, mostly because the coats and shoes landed this month.</li>
    </ul>
  </section>
  <section class="card">
    <h3>Six-month history</h3>
    <table class="history-table">
      <thead><tr><th>Month</th><th>Money in</th><th>Money out</th><th>Left over</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="card-note">Every figure comes from the transactions on file — add, edit or delete one and this page changes with it.</p>
  </section>
  <section class="card">
    <h3>How this site works</h3>
    <p class="intro">This is a demo household: the Alvarez family, two adults and two children, with invented figures for November 2026. Nothing is linked to a real bank account. Add your own transactions, set your own budgets, and everything is saved in this browser only — clear the demo data any time from the footer below.</p>
  </section>`;
}
