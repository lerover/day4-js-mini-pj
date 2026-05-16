const entryForm = document.querySelector("#entryForm");
const descriptionInput = document.querySelector("#descriptionInput");
const amountInput = document.querySelector("#amountInput");
const typeInput = document.querySelector("#typeInput");
const categoryInput = document.querySelector("#categoryInput");
const submitButton = document.querySelector("#submitButton");
const cancelEditButton = document.querySelector("#cancelEditButton");
const formTitle = document.querySelector("#formTitle");
const transactionList = document.querySelector("#transactionList");
const emptyState = document.querySelector("#emptyState");
const clearAllButton = document.querySelector("#clearAllButton");
const balanceAmount = document.querySelector("#balanceAmount");
const incomeAmount = document.querySelector("#incomeAmount");
const expenseAmount = document.querySelector("#expenseAmount");
const recordCount = document.querySelector("#recordCount");
const incomeBar = document.querySelector("#incomeBar");
const expenseBar = document.querySelector("#expenseBar");
const chartIncomeLabel = document.querySelector("#chartIncomeLabel");
const chartExpenseLabel = document.querySelector("#chartExpenseLabel");
const chartStatus = document.querySelector("#chartStatus");
const ratioRing = document.querySelector("#ratioRing");
const ratioText = document.querySelector("#ratioText");

const STORAGE_KEY = "luxuryExpenseTrackerTransactions";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let editingId = null;

function formatMoney(amount) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(amount);
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function calculateTotals() {
  return transactions.reduce(
    (totals, transaction) => {
      if (transaction.type === "income") {
        totals.income += transaction.amount;
      } else {
        totals.expense += transaction.amount;
      }

      totals.balance = totals.income - totals.expense;
      return totals;
    },
    { income: 0, expense: 0, balance: 0 }
  );
}

function updateSummary() {
  const totals = calculateTotals();

  balanceAmount.textContent = formatMoney(totals.balance);
  incomeAmount.textContent = formatMoney(totals.income);
  expenseAmount.textContent = formatMoney(totals.expense);
  recordCount.textContent = transactions.length;
}

function updateChart() {
  const { income, expense } = calculateTotals();
  const maxAmount = Math.max(income, expense, 1);
  const incomeWidth = (income / maxAmount) * 100;
  const expenseWidth = (expense / maxAmount) * 100;
  const ratio = income > 0 ? Math.min((expense / income) * 100, 999) : 0;
  const ringDegrees = Math.min(ratio, 100) * 3.6;

  incomeBar.style.width = `${incomeWidth}%`;
  expenseBar.style.width = `${expenseWidth}%`;
  chartIncomeLabel.textContent = formatMoney(income);
  chartExpenseLabel.textContent = formatMoney(expense);
  chartStatus.textContent = transactions.length ? "Live data" : "No data";
  ratioText.textContent = `${Math.round(ratio)}%`;
  ratioRing.style.background = `conic-gradient(var(--coral) ${ringDegrees}deg, rgba(255, 255, 255, 0.08) ${ringDegrees}deg)`;
}

function resetForm() {
  editingId = null;
  entryForm.reset();
  typeInput.value = "income";
  formTitle.textContent = "Add Transaction";
  submitButton.textContent = "Add Transaction";
  cancelEditButton.hidden = true;
}

function createTransaction({ description, amount, type, category }) {
  transactions.unshift({
    id: Date.now().toString(),
    description,
    amount,
    type,
    category,
    date: new Date().toLocaleDateString("en", {
      month: "short",
      day: "numeric",
      year: "numeric"
    })
  });
}

function updateTransaction(id, data) {
  transactions = transactions.map((transaction) => {
    if (transaction.id === id) {
      return {
        ...transaction,
        ...data
      };
    }

    return transaction;
  });
}

function deleteTransaction(id) {
  transactions = transactions.filter((transaction) => transaction.id !== id);

  if (editingId === id) {
    resetForm();
  }

  saveTransactions();
  render();
}

function editTransaction(id) {
  const transaction = transactions.find((item) => item.id === id);

  if (!transaction) {
    return;
  }

  editingId = id;
  descriptionInput.value = transaction.description;
  amountInput.value = transaction.amount;
  typeInput.value = transaction.type;
  categoryInput.value = transaction.category;
  formTitle.textContent = "Edit Transaction";
  submitButton.textContent = "Save Changes";
  cancelEditButton.hidden = false;
  descriptionInput.focus();
}

function renderTransactions() {
  transactionList.innerHTML = "";

  transactions.forEach((transaction) => {
    const item = document.createElement("li");
    item.className = "transaction-item";
    item.dataset.id = transaction.id;

    const sign = transaction.type === "income" ? "+" : "-";

    const main = document.createElement("div");
    main.className = "transaction-main";

    const title = document.createElement("p");
    title.className = "transaction-title";
    title.textContent = transaction.description;

    const meta = document.createElement("p");
    meta.className = "transaction-meta";
    meta.textContent = `${transaction.category} · ${transaction.date}`;

    const side = document.createElement("div");
    side.className = "transaction-side";

    const amount = document.createElement("span");
    amount.className = `transaction-amount ${transaction.type}`;
    amount.textContent = `${sign}${formatMoney(transaction.amount)}`;

    const actions = document.createElement("div");
    actions.className = "actions";

    const editButton = document.createElement("button");
    editButton.className = "action-button edit";
    editButton.type = "button";
    editButton.dataset.action = "edit";
    editButton.setAttribute("aria-label", "Edit transaction");
    editButton.textContent = "Edit";

    const deleteButton = document.createElement("button");
    deleteButton.className = "action-button delete";
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.setAttribute("aria-label", "Delete transaction");
    deleteButton.textContent = "×";

    main.append(title, meta);
    actions.append(editButton, deleteButton);
    side.append(amount, actions);
    item.append(main, side);

    transactionList.appendChild(item);
  });

  emptyState.classList.toggle("show", transactions.length === 0);
  clearAllButton.hidden = transactions.length === 0;
}

function render() {
  renderTransactions();
  updateSummary();
  updateChart();
}

entryForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const type = typeInput.value;
  const category = categoryInput.value.trim();

  if (!description || !category || amount <= 0) {
    return;
  }

  const data = { description, amount, type, category };

  if (editingId) {
    updateTransaction(editingId, data);
  } else {
    createTransaction(data);
  }

  saveTransactions();
  render();
  resetForm();
  descriptionInput.focus();
});

transactionList.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  const item = event.target.closest(".transaction-item");

  if (!button || !item) {
    return;
  }

  if (button.dataset.action === "edit") {
    editTransaction(item.dataset.id);
  }

  if (button.dataset.action === "delete") {
    deleteTransaction(item.dataset.id);
  }
});

cancelEditButton.addEventListener("click", () => {
  resetForm();
});

clearAllButton.addEventListener("click", () => {
  transactions = [];
  resetForm();
  saveTransactions();
  render();
});

render();
