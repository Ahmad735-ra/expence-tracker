/**
 * SpendWise - Modern Expense Tracker
 * Core Application Logic, Backend API Sync & DOM Rendering
 */

const isLocalFile = window.location.protocol === 'file:';
const isLocalHost =
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname === 'localhost';

const API_BASE_URL = isLocalFile
  ? 'http://127.0.0.1:8001/api/transactions'
  : isLocalHost && window.location.port !== '8001'
    ? 'http://127.0.0.1:8001/api/transactions'
    : `${window.location.origin}/api/transactions`;

const CATEGORY_META = {
  'Food & Dining': {
    icon: 'fa-utensils',
    bg: 'rgba(249, 115, 22, 0.14)',
    color: '#EA580C'
  },
  'Salary & Wages': {
    icon: 'fa-briefcase',
    bg: 'rgba(16, 185, 129, 0.14)',
    color: '#059669'
  },
  'Housing & Rent': {
    icon: 'fa-house',
    bg: 'rgba(59, 130, 246, 0.14)',
    color: '#2563EB'
  },
  'Shopping': {
    icon: 'fa-bag-shopping',
    bg: 'rgba(236, 72, 153, 0.14)',
    color: '#DB2777'
  },
  'Transportation': {
    icon: 'fa-car',
    bg: 'rgba(14, 165, 233, 0.14)',
    color: '#0284C7'
  },
  'Utilities & Bills': {
    icon: 'fa-bolt',
    bg: 'rgba(234, 179, 8, 0.16)',
    color: '#CA8A04'
  },
  'Entertainment': {
    icon: 'fa-film',
    bg: 'rgba(168, 85, 247, 0.14)',
    color: '#9333EA'
  },
  'Health & Medical': {
    icon: 'fa-notes-medical',
    bg: 'rgba(239, 68, 68, 0.14)',
    color: '#DC2626'
  },
  'Investment & Freelance': {
    icon: 'fa-chart-line',
    bg: 'rgba(20, 184, 166, 0.14)',
    color: '#0D9488'
  },
  'Other': {
    icon: 'fa-shapes',
    bg: 'rgba(100, 116, 139, 0.14)',
    color: '#475569'
  }
};

const SAMPLE_TRANSACTIONS = [
  {
    title: 'Monthly Salary Deposit',
    amount: 3200.00,
    type: 'income',
    category: 'Salary & Wages',
    date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Apartment Rent',
    amount: 950.00,
    type: 'expense',
    category: 'Housing & Rent',
    date: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Supermarket Groceries',
    amount: 142.50,
    type: 'expense',
    category: 'Food & Dining',
    date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  },
  {
    title: 'Freelance UI/UX Project',
    amount: 450.00,
    type: 'income',
    category: 'Investment & Freelance',
    date: new Date().toISOString().split('T')[0]
  },
  {
    title: 'Electricity & Internet Bill',
    amount: 88.00,
    type: 'expense',
    category: 'Utilities & Bills',
    date: new Date().toISOString().split('T')[0]
  }
];

const state = {
  transactions: [],
  filterCategory: 'all',
  filterType: 'all',
  searchQuery: '',
  sortOrder: 'date-desc',
  currency: '$',
  theme: 'light'
};

const DOM = {
  totalBalance: document.getElementById('totalBalance'),
  totalIncome: document.getElementById('totalIncome'),
  totalExpenses: document.getElementById('totalExpenses'),
  incomeCount: document.getElementById('incomeCount'),
  expenseCount: document.getElementById('expenseCount'),
  balanceStatusText: document.getElementById('balanceStatusText'),
  savingsBadge: document.getElementById('savingsBadge'),
  totalRecordsCount: document.getElementById('totalRecordsCount'),
  form: document.getElementById('transactionForm'),
  titleInput: document.getElementById('transTitle'),
  amountInput: document.getElementById('transAmount'),
  categorySelect: document.getElementById('transCategory'),
  dateInput: document.getElementById('transDate'),
  typeInputs: document.querySelectorAll('input[name="transactionType"]'),
  formCurrencyPrefix: document.getElementById('formCurrencyPrefix'),
  titleError: document.getElementById('titleError'),
  amountError: document.getElementById('amountError'),
  categoryError: document.getElementById('categoryError'),
  dateError: document.getElementById('dateError'),
  transactionList: document.getElementById('transactionList'),
  emptyState: document.getElementById('emptyState'),
  emptyStateTitle: document.getElementById('emptyStateTitle'),
  emptyStateText: document.getElementById('emptyStateText'),
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  tabBtns: document.querySelectorAll('.tab-btn'),
  categoryFilter: document.getElementById('categoryFilter'),
  sortFilter: document.getElementById('sortFilter'),
  currencySelect: document.getElementById('currencySelect'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  fillSampleBtn: document.getElementById('fillSampleBtn'),
  emptyLoadSampleBtn: document.getElementById('emptyLoadSampleBtn'),
  clearAllBtn: document.getElementById('clearAllBtn'),
  toastContainer: document.getElementById('toastContainer'),
  currentYear: document.getElementById('currentYear')
};

async function init() {
  if (DOM.currentYear) {
    DOM.currentYear.textContent = new Date().getFullYear();
  }
  if (DOM.dateInput) {
    DOM.dateInput.value = new Date().toISOString().split('T')[0];
  }
  loadStoredPreferences();
  setupEventListeners();
  await fetchTransactionsFromBackend();
  render();
}

function loadStoredPreferences() {
  const savedCurrency = localStorage.getItem('spendwise_currency');
  if (savedCurrency && DOM.currencySelect) {
    state.currency = savedCurrency;
    DOM.currencySelect.value = savedCurrency;
    if (DOM.formCurrencyPrefix) {
      DOM.formCurrencyPrefix.textContent = savedCurrency;
    }
  }
  const savedTheme = localStorage.getItem('spendwise_theme') || 'light';
  state.theme = savedTheme;
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);
}

function normalizeTransaction(row) {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount) || 0,
    type: row.type || row.tx_type || 'expense',
    category: row.category || 'Other',
    date: row.date || row.tx_date || ''
  };
}

async function fetchTransactionsFromBackend() {
  try {
    const res = await fetch(API_BASE_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const rows = Array.isArray(data)
      ? data
      : Array.isArray(data.transactions)
        ? data.transactions
        : [];
    state.transactions = rows.map(normalizeTransaction);
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
  } catch (err) {
    console.warn('Backend unreachable, using cached data:', err);
    const rawData = localStorage.getItem('expense_tracker_data');
    if (rawData) {
      try {
        state.transactions = JSON.parse(rawData).map(normalizeTransaction);
      } catch (_) {
        state.transactions = [];
      }
    }
    showToast('Backend API se rabta nahi ho saka; server check karein.', 'danger');
  }
}

async function createTransactionOnBackend(tx) {
  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: tx.title,
      amount: tx.amount,
      type: tx.type,
      category: tx.category,
      date: tx.date,
      note: ''
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `HTTP ${res.status}`);
  }
  const created = await res.json();
  return normalizeTransaction(created);
}

async function deleteTransactionOnBackend(id) {
  const res = await fetch(`${API_BASE_URL}/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
}

function setupEventListeners() {
  if (DOM.form) {
    DOM.form.addEventListener('submit', handleAddTransaction);
  }
  if (DOM.titleInput) {
    DOM.titleInput.addEventListener('input', () => {
      if (DOM.titleError) DOM.titleError.textContent = '';
    });
  }
  if (DOM.amountInput) {
    DOM.amountInput.addEventListener('input', () => {
      if (DOM.amountError) DOM.amountError.textContent = '';
    });
  }
  if (DOM.categorySelect) {
    DOM.categorySelect.addEventListener('change', () => {
      if (DOM.categoryError) DOM.categoryError.textContent = '';
    });
  }
  if (DOM.dateInput) {
    DOM.dateInput.addEventListener('input', () => {
      if (DOM.dateError) DOM.dateError.textContent = '';
    });
  }

  DOM.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filterType = btn.dataset.filterType;
      render();
    });
  });

  if (DOM.categoryFilter) {
    DOM.categoryFilter.addEventListener('change', (e) => {
      state.filterCategory = e.target.value;
      render();
    });
  }

  if (DOM.sortFilter) {
    DOM.sortFilter.addEventListener('change', (e) => {
      state.sortOrder = e.target.value;
      render();
    });
  }

  if (DOM.searchInput) {
    DOM.searchInput.addEventListener('input', (e) => {
      state.searchQuery = e.target.value.trim().toLowerCase();
      if (DOM.clearSearchBtn) {
        DOM.clearSearchBtn.style.display = state.searchQuery ? 'block' : 'none';
      }
      render();
    });
  }

  if (DOM.clearSearchBtn) {
    DOM.clearSearchBtn.addEventListener('click', () => {
      if (DOM.searchInput) DOM.searchInput.value = '';
      state.searchQuery = '';
      DOM.clearSearchBtn.style.display = 'none';
      render();
      if (DOM.searchInput) DOM.searchInput.focus();
    });
  }

  if (DOM.currencySelect) {
    DOM.currencySelect.addEventListener('change', (e) => {
      state.currency = e.target.value;
      if (DOM.formCurrencyPrefix) {
        DOM.formCurrencyPrefix.textContent = state.currency;
      }
      localStorage.setItem('spendwise_currency', state.currency);
      render();
      showToast(`Currency changed to ${state.currency}`, 'info');
    });
  }

  if (DOM.themeToggleBtn) {
    DOM.themeToggleBtn.addEventListener('click', toggleTheme);
  }
  if (DOM.fillSampleBtn) {
    DOM.fillSampleBtn.addEventListener('click', handleLoadDemoData);
  }
  if (DOM.emptyLoadSampleBtn) {
    DOM.emptyLoadSampleBtn.addEventListener('click', handleLoadDemoData);
  }
  if (DOM.clearAllBtn) {
    DOM.clearAllBtn.addEventListener('click', handleClearAll);
  }

  if (DOM.transactionList) {
    DOM.transactionList.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('.delete-btn');
      if (deleteBtn) {
        const id = deleteBtn.getAttribute('data-id');
        handleDeleteTransaction(id);
      }
    });
  }
}

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('spendwise_theme', state.theme);
  updateThemeIcon(state.theme);
  showToast(`Switched to ${state.theme} mode`, 'info');
}

function updateThemeIcon(theme) {
  if (!DOM.themeToggleBtn) return;
  const icon = DOM.themeToggleBtn.querySelector('i');
  if (!icon) return;
  if (theme === 'dark') {
    icon.className = 'fa-solid fa-sun';
    DOM.themeToggleBtn.title = 'Switch to Light Mode';
  } else {
    icon.className = 'fa-solid fa-moon';
    DOM.themeToggleBtn.title = 'Switch to Dark Mode';
  }
}

async function handleAddTransaction(e) {
  e.preventDefault();

  if (DOM.titleError) DOM.titleError.textContent = '';
  if (DOM.amountError) DOM.amountError.textContent = '';
  if (DOM.categoryError) DOM.categoryError.textContent = '';
  if (DOM.dateError) DOM.dateError.textContent = '';

  const title = DOM.titleInput ? DOM.titleInput.value.trim() : '';
  const rawAmount = DOM.amountInput ? parseFloat(DOM.amountInput.value) : NaN;
  const category = DOM.categorySelect ? DOM.categorySelect.value : '';
  const date = DOM.dateInput ? DOM.dateInput.value : '';
  const typeChecked = document.querySelector('input[name="transactionType"]:checked');
  const type = typeChecked ? typeChecked.value : 'expense';

  let isValid = true;

  if (!title && DOM.titleError) {
    DOM.titleError.textContent = 'Please provide a transaction title.';
    isValid = false;
  }

  if ((isNaN(rawAmount) || rawAmount <= 0) && DOM.amountError) {
    DOM.amountError.textContent = 'Amount must be greater than 0.';
    isValid = false;
  }

  if (!category && DOM.categoryError) {
    DOM.categoryError.textContent = 'Please choose a category.';
    isValid = false;
  }

  if (!date && DOM.dateError) {
    DOM.dateError.textContent = 'Please select a date.';
    isValid = false;
  }

  if (!isValid) return;

  const roundedAmount = Math.round(rawAmount * 100) / 100;

  try {
    const savedTx = await createTransactionOnBackend({
      title,
      amount: roundedAmount,
      type,
      category,
      date
    });

    state.transactions.unshift(savedTx);
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));

    if (DOM.form) DOM.form.reset();
    if (DOM.dateInput) DOM.dateInput.value = new Date().toISOString().split('T')[0];
    const defaultExpenseRadio = document.querySelector('input[name="transactionType"][value="expense"]');
    if (defaultExpenseRadio) defaultExpenseRadio.checked = true;

    render();
    showToast(`Added "${title}" (${type === 'income' ? '+' : '-'}${formatCurrency(savedTx.amount)})`, 'success');
  } catch (err) {
    console.error('Failed to add transaction:', err);
    showToast('Database mein transaction save nahi ho saki.', 'danger');
  }
}

async function handleDeleteTransaction(id) {
  const target = state.transactions.find(tx => String(tx.id) === String(id));
  if (!target) return;

  try {
    await deleteTransactionOnBackend(target.id);
    state.transactions = state.transactions.filter(tx => String(tx.id) !== String(id));
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
    render();
    showToast(`Deleted "${target.title}"`, 'danger');
  } catch (err) {
    console.error('Failed to delete transaction:', err);
    showToast('Database se transaction delete nahi ho saki.', 'danger');
  }
}

async function handleClearAll() {
  if (state.transactions.length === 0) {
    showToast('No transactions to clear.', 'info');
    return;
  }

  const confirmed = window.confirm('Are you sure you want to delete all transactions? This action cannot be undone.');
  if (!confirmed) return;

  try {
    await Promise.all(state.transactions.map(tx => deleteTransactionOnBackend(tx.id)));
    state.transactions = [];
    localStorage.setItem('expense_tracker_data', JSON.stringify(state.transactions));
    render();
    showToast('All transactions cleared.', 'danger');
  } catch (err) {
    console.error('Failed to clear all transactions:', err);
    await fetchTransactionsFromBackend();
    render();
    showToast('Sab transactions clear karte waqt masla aaya.', 'danger');
  }
}

async function handleLoadDemoData() {
  try {
    for (const sample of SAMPLE_TRANSACTIONS) {
      await createTransactionOnBackend(sample);
    }
    await fetchTransactionsFromBackend();
    render();
    showToast('Demo data saved to database!', 'success');
  } catch (err) {
    console.error('Failed to load demo data:', err);
    showToast('Demo data database mein save nahi ho saka.', 'danger');
  }
}

function calculateSummary() {
  let totalIncome = 0;
  let totalExpenses = 0;
  let incomeTxCount = 0;
  let expenseTxCount = 0;

  state.transactions.forEach(tx => {
    const val = Number(tx.amount) || 0;
    if (tx.type === 'income') {
      totalIncome += val;
      incomeTxCount++;
    } else {
      totalExpenses += val;
      expenseTxCount++;
    }
  });

  const netBalance = totalIncome - totalExpenses;

  return {
    netBalance,
    totalIncome,
    totalExpenses,
    incomeTxCount,
    expenseTxCount
  };
}

function formatCurrency(amount) {
  const formattedNumber = Math.abs(amount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${state.currency}${formattedNumber}`;
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function getFilteredAndSortedTransactions() {
  let list = [...state.transactions];

  if (state.filterType !== 'all') {
    list = list.filter(item => item.type === state.filterType);
  }

  if (state.filterCategory !== 'all') {
    list = list.filter(item => item.category === state.filterCategory);
  }

  if (state.searchQuery) {
    list = list.filter(item => {
      const matchTitle = item.title.toLowerCase().includes(state.searchQuery);
      const matchCategory = item.category.toLowerCase().includes(state.searchQuery);
      const matchAmount = item.amount.toString().includes(state.searchQuery);
      return matchTitle || matchCategory || matchAmount;
    });
  }

  list.sort((a, b) => {
    if (state.sortOrder === 'date-desc') {
      return new Date(b.date) - new Date(a.date);
    } else if (state.sortOrder === 'date-asc') {
      return new Date(a.date) - new Date(b.date);
    } else if (state.sortOrder === 'amount-desc') {
      return b.amount - a.amount;
    } else if (state.sortOrder === 'amount-asc') {
      return a.amount - b.amount;
    }
    return 0;
  });

  return list;
}

function render() {
  const summary = calculateSummary();

  const isNegative = summary.netBalance < 0;
  if (DOM.totalBalance) {
    DOM.totalBalance.textContent = `${isNegative ? '-' : ''}${formatCurrency(summary.netBalance)}`;
  }
  if (DOM.totalIncome) {
    DOM.totalIncome.textContent = formatCurrency(summary.totalIncome);
  }
  if (DOM.totalExpenses) {
    DOM.totalExpenses.textContent = formatCurrency(summary.totalExpenses);
  }
  if (DOM.incomeCount) {
    DOM.incomeCount.textContent = `${summary.incomeTxCount} transaction${summary.incomeTxCount === 1 ? '' : 's'}`;
  }
  if (DOM.expenseCount) {
    DOM.expenseCount.textContent = `${summary.expenseTxCount} transaction${summary.expenseTxCount === 1 ? '' : 's'}`;
  }
  if (DOM.balanceStatusText) {
    if (summary.netBalance > 0) {
      DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-arrow-trend-up"></i> Positive Cashflow (+ Net Savings)';
    } else if (summary.netBalance < 0) {
      DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Negative Cashflow (Expenses exceed Income)';
    } else {
      DOM.balanceStatusText.innerHTML = '<i class="fa-solid fa-scale-balanced"></i> Balanced cash flow ($0.00)';
    }
  }
  if (DOM.totalRecordsCount) {
    DOM.totalRecordsCount.textContent = state.transactions.length;
  }

  const filteredList = getFilteredAndSortedTransactions();

  if (!DOM.transactionList || !DOM.emptyState) return;

  if (filteredList.length === 0) {
    DOM.transactionList.innerHTML = '';
    DOM.emptyState.style.display = 'flex';

    if (state.transactions.length === 0) {
      if (DOM.emptyStateTitle) DOM.emptyStateTitle.textContent = 'No Transactions Yet';
      if (DOM.emptyStateText) {
        DOM.emptyStateText.textContent = 'Add your first income or expense from the form on the left, or click below to load demo data.';
      }
      if (DOM.emptyLoadSampleBtn) DOM.emptyLoadSampleBtn.style.display = 'inline-flex';
    } else {
      if (DOM.emptyStateTitle) DOM.emptyStateTitle.textContent = 'No Matches Found';
      if (DOM.emptyStateText) {
        DOM.emptyStateText.textContent = 'Try adjusting your search query, type filter, or category selector.';
      }
      if (DOM.emptyLoadSampleBtn) DOM.emptyLoadSampleBtn.style.display = 'none';
    }
  } else {
    DOM.emptyState.style.display = 'none';
    DOM.transactionList.innerHTML = filteredList.map(tx => {
      const isIncome = tx.type === 'income';
      const meta = CATEGORY_META[tx.category] || CATEGORY_META['Other'];
      const sign = isIncome ? '+' : '-';
      const formattedAmt = `${sign} ${formatCurrency(tx.amount)}`;
      const amountClass = isIncome ? 'income' : 'expense';
      const readableDate = formatDate(tx.date);

      return `
        <li class="trans-item" data-id="${escapeHtml(tx.id)}">
          <div class="trans-left">
            <div class="trans-cat-badge" style="background-color: ${meta.bg}; color: ${meta.color};">
              <i class="fa-solid ${meta.icon}"></i>
            </div>
            <div class="trans-details">
              <span class="trans-title" title="${escapeHtml(tx.title)}">${escapeHtml(tx.title)}</span>
              <div class="trans-meta">
                <span class="trans-category-tag">${escapeHtml(tx.category)}</span>
                <span>&bull;</span>
                <span>${readableDate}</span>
              </div>
            </div>
          </div>
          <div class="trans-right">
            <span class="trans-amount ${amountClass}">${formattedAmt}</span>
            <button class="delete-btn" data-id="${escapeHtml(tx.id)}" title="Delete Transaction" aria-label="Delete ${escapeHtml(tx.title)}">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </li>
      `;
    }).join('');
  }
}

function escapeHtml(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showToast(message, type = 'info') {
  if (!DOM.toastContainer) return;

  const toast = document.createElement('div');
  toast.className = 'toast';

  let iconHtml = '<i class="fa-solid fa-circle-info toast-icon-info"></i>';
  if (type === 'success') {
    iconHtml = '<i class="fa-solid fa-circle-check toast-icon-success"></i>';
  } else if (type === 'danger') {
    iconHtml = '<i class="fa-solid fa-circle-xmark toast-icon-danger"></i>';
  }

  toast.innerHTML = `
    ${iconHtml}
    <span>${escapeHtml(message)}</span>
  `;

  DOM.toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

document.addEventListener('DOMContentLoaded', init);