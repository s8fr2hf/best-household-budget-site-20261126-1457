// App boot: hash routing (#/dashboard, #/transactions, #/budgets, #/insights),
// month navigation, and all the forms and buttons the views render.
// The site is one page; the hash picks which view renders into #page.
import { CATEGORIES, INCOME_CATEGORIES } from './data.js';
import { DEFAULT_MONTH, HOUSEHOLD_MEMBERS, HOUSEHOLD_NAME, money, monthLabel, shiftMonth, store } from './store.js';
import { budgetsView, dashboardView, editForm, insightsView, transactionsView } from './views.js';

const page = document.getElementById('page');
const monthLabelEl = document.getElementById('current-month');
const footerNote = document.getElementById('footer-note');

let month = DEFAULT_MONTH;
let editingId = null;
let filter = { q: '', kind: 'all', category: 'all' };

function route() {
  const hash = location.hash || '#/dashboard';
  const name = hash.replace(/^#\//, '').split('?')[0];
  document.querySelectorAll('.nav-link').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === `#/${name}` || (name === '' && a.getAttribute('href') === '#/dashboard'));
  });
  if (name === 'transactions') page.innerHTML = transactionsView(month, filter);
  else if (name === 'budgets') page.innerHTML = budgetsView(month);
  else if (name === 'insights') page.innerHTML = insightsView(month);
  else page.innerHTML = dashboardView(month);
  monthLabelEl.textContent = monthLabel(month);
  fillCategorySelect();
  if (editingId) openEditor(editingId);
  window.scrollTo(0, 0);
}

function fillCategorySelect() {
  const sel = document.getElementById('add-category');
  if (!sel) return;
  const kind = document.getElementById('add-kind').value;
  const cats = kind === 'income' ? INCOME_CATEGORIES : CATEGORIES;
  sel.innerHTML = cats.map((c) => `<option value="${c.id}">${c.label}</option>`).join('');
}

function openEditor(id) {
  const tx = store.state.transactions.find((t) => t.id === id);
  const slot = document.getElementById('edit-slot');
  if (!tx || !slot) return;
  slot.innerHTML = editForm(tx);
  slot.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const cancel = document.getElementById('cancel-edit');
  if (cancel) cancel.addEventListener('click', () => { editingId = null; slot.innerHTML = ''; });
  const kindSel = document.getElementById('edit-kind');
  const catSel = document.getElementById('edit-category');
  if (kindSel && catSel) {
    kindSel.addEventListener('change', () => {
      const cats = kindSel.value === 'income' ? INCOME_CATEGORIES : CATEGORIES;
      catSel.innerHTML = cats.map((c) => `<option value="${c.id}">${c.label}</option>`).join('');
    });
  }
}

function readTxForm(form) {
  const data = new FormData(form);
  const amount = Number(data.get('amount'));
  const date = String(data.get('date') || '');
  const note = String(data.get('note') || '').trim();
  if (!date || !note || !Number.isFinite(amount) || amount <= 0) return null;
  return {
    kind: String(data.get('kind')),
    date,
    category: String(data.get('category')),
    note,
    amount: Math.round(amount * 100) / 100,
  };
}

document.addEventListener('click', (event) => {
  const shiftBtn = event.target.closest('[data-month-shift]');
  if (shiftBtn) {
    month = shiftMonth(month, Number(shiftBtn.dataset.monthShift));
    editingId = null;
    route();
    return;
  }
  const editBtn = event.target.closest('[data-edit-tx]');
  if (editBtn) {
    editingId = editBtn.dataset.editTx;
    if (!location.hash.startsWith('#/transactions')) location.hash = '#/transactions';
    else openEditor(editingId);
    return;
  }
  const delBtn = event.target.closest('[data-delete-tx]');
  if (delBtn) {
    const tx = store.state.transactions.find((t) => t.id === delBtn.dataset.deleteTx);
    if (tx && window.confirm(`Delete “${tx.note}” (${money(tx.amount)})?`)) {
      store.deleteTransaction(tx.id);
      editingId = null;
      route();
    }
    return;
  }
  if (event.target.id === 'clear-filter') {
    filter = { q: '', kind: 'all', category: 'all' };
    route();
  }
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  if (form.id === 'add-form') {
    const tx = readTxForm(form);
    if (!tx) return;
    store.addTransaction(tx);
    month = tx.date.slice(0, 7);
    filter = { q: '', kind: 'all', category: 'all' };
    route();
    return;
  }
  if (form.id === 'edit-form') {
    const tx = readTxForm(form);
    if (!tx) return;
    store.updateTransaction(form.dataset.editId, tx);
    editingId = null;
    route();
    return;
  }
  if (form.id === 'filter-form') {
    const data = new FormData(form);
    filter = {
      q: String(data.get('q') || ''),
      kind: String(data.get('kind') || 'all'),
      category: String(data.get('category') || 'all'),
    };
    route();
    return;
  }
  if (form.id === 'goal-form') {
    const amount = Number(new FormData(form).get('saved'));
    if (Number.isFinite(amount) && amount >= 0) {
      store.setGoalSaved(amount);
      route();
    }
    return;
  }
  if (form.dataset.budgetFor) {
    const amount = Number(new FormData(form).get('amount'));
    if (Number.isFinite(amount) && amount >= 0) {
      store.setBudget(form.dataset.budgetFor, amount);
      route();
    }
  }
});

document.addEventListener('change', (event) => {
  if (event.target.id === 'add-kind') fillCategorySelect();
});

document.getElementById('reset-demo').addEventListener('click', () => {
  if (window.confirm('Reset everything back to the Alvarez demo data? Your changes will be lost.')) {
    store.resetDemo();
    month = DEFAULT_MONTH;
    filter = { q: '', kind: 'all', category: 'all' };
    editingId = null;
    route();
  }
});

document.getElementById('household-name').textContent = HOUSEHOLD_NAME;
document.getElementById('household-members').textContent = HOUSEHOLD_MEMBERS;
footerNote.textContent = 'Demo data: a fictional household. Nothing here is real bank data. Your changes are saved in this browser only.';
window.addEventListener('hashchange', route);
route();
