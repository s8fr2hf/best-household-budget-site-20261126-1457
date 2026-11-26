// Budget store: keeps the household's transactions and budgets, saves them to
// localStorage, and answers the questions the views ask (totals, running
// balance, per-category spend, month lists). Nothing here touches the network.
import { CATEGORIES, DEMO_TRANSACTIONS, MONTHLY_BUDGETS, SAVINGS_GOAL } from './data.js';

const STORAGE_KEY = 'alvarez-budget-v1';

export const HOUSEHOLD_NAME = 'The Alvarez household';
export const HOUSEHOLD_MEMBERS = 'Marta, Diego, Sofia & Leo';
export const DEFAULT_MONTH = '2026-11';

export function monthLabel(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function monthShort(ym) {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

export function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthOf(dateStr) {
  return dateStr.slice(0, 7);
}

export function money(n) {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export function moneySigned(n) {
  return (n < 0 ? '−' : '+') + money(Math.abs(n)).slice(0);
}

function freshState() {
  return {
    transactions: DEMO_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...MONTHLY_BUDGETS },
    goal: { ...SAVINGS_GOAL },
    edited: false,
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || typeof parsed.budgets !== 'object') return freshState();
    return { ...freshState(), ...parsed, edited: true };
  } catch {
    return freshState();
  }
}

export const store = {
  state: loadState(),

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Storage full or unavailable: the site keeps working in memory.
    }
  },

  resetDemo() {
    this.state = freshState();
    this.save();
  },

  addTransaction(tx) {
    const id = `u${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
    this.state.transactions.push({ ...tx, id });
    this.state.edited = true;
    this.save();
    return id;
  },

  updateTransaction(id, patch) {
    const tx = this.state.transactions.find((t) => t.id === id);
    if (!tx) return false;
    Object.assign(tx, patch);
    this.state.edited = true;
    this.save();
    return true;
  },

  deleteTransaction(id) {
    const before = this.state.transactions.length;
    this.state.transactions = this.state.transactions.filter((t) => t.id !== id);
    if (this.state.transactions.length !== before) {
      this.state.edited = true;
      this.save();
      return true;
    }
    return false;
  },

  setBudget(categoryId, amount) {
    this.state.budgets[categoryId] = Math.max(0, Math.round(amount));
    this.state.edited = true;
    this.save();
  },

  setGoalSaved(amount) {
    this.state.goal.saved = Math.max(0, Math.round(amount));
    this.state.edited = true;
    this.save();
  },

  transactionsForMonth(ym) {
    return this.state.transactions
      .filter((t) => monthOf(t.date) === ym)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  },

  allMonths() {
    const set = new Set(this.state.transactions.map((t) => monthOf(t.date)));
    return [...set].sort();
  },

  monthTotals(ym) {
    const rows = this.state.transactions.filter((t) => monthOf(t.date) === ym);
    let income = 0;
    let spending = 0;
    for (const t of rows) {
      if (t.kind === 'income') income += t.amount;
      else spending += t.amount;
    }
    return { income, spending, balance: income - spending, count: rows.length };
  },

  // Running balance across all history, up to and including the given month.
  balanceThrough(ym) {
    let balance = 0;
    for (const t of this.state.transactions) {
      if (monthOf(t.date) <= ym) balance += t.kind === 'income' ? t.amount : -t.amount;
    }
    return balance;
  },

  categorySpend(ym) {
    const spend = {};
    for (const c of CATEGORIES) spend[c.id] = 0;
    for (const t of this.state.transactions) {
      if (t.kind === 'expense' && monthOf(t.date) === ym && spend[t.category] !== undefined) {
        spend[t.category] += t.amount;
      }
    }
    return spend;
  },

  categoryIncome(ym) {
    const got = {};
    for (const t of this.state.transactions) {
      if (t.kind === 'income' && monthOf(t.date) === ym) {
        got[t.category] = (got[t.category] || 0) + t.amount;
      }
    }
    return got;
  },

  // Six months ending at ym, oldest first, for the trend chart.
  lastSixMonths(ym) {
    const out = [];
    for (let i = 5; i >= 0; i--) out.push(shiftMonth(ym, -i));
    return out;
  },
};
