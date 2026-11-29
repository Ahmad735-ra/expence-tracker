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

// Category metadata: icons, colors, background styling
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

// Initial sample data for demo loading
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

// App State
const state = {
  transactions: [],
  filterCategory: 'all',
  filterType: 'all',
  searchQuery: '',
  sortOrder: 'date-desc',
  currency: '$',
  theme: 'light'
};

// DOM Selectors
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

// ==========================================================================
// Initialization
// ==========================================================================
async function init() {
  if (DOM.currentYear) {
    DOM.currentYear.textContent = new Date().getFullYear();
  }

  const todayStr = new Date().toISOString().split('T')[0];