
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("budget-form");
  const budgetList = document.getElementById("budget-list");
  const message = document.getElementById("budget-message");

  const STORAGE_KEY = "ebbudget_budgets";

  function getBudgets() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveBudgets(budgets) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
  }

  function renderBudgets() {
    const budgets = getBudgets();
    budgetList.replaceChildren();

    if (budgets.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No budgets created yet.";
      budgetList.appendChild(empty);
      return;
    }

    budgets.forEach(budget => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = budget.name;

      const amount = document.createElement("p");
      amount.textContent = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: budget.currency
      }).format(budget.amount);

      const details = document.createElement("p");
      details.textContent =
        `${budget.wallet} wallet • ${budget.period} • ${budget.startDate}` +
        (budget.endDate ? ` to ${budget.endDate}` : "");

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        const updated = getBudgets().filter(item => item.id !== budget.id);
        saveBudgets(updated);
        renderBudgets();
      });

      card.append(title, amount, details, deleteButton);
      budgetList.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("budget-name").value.trim();
    const wallet = document.getElementById("budget-wallet").value;
    const amount = Number(document.getElementById("budget-amount").value);
    const currency = document.getElementById("budget-currency").value;
    const period = document.getElementById("budget-period").value;
    const startDate = document.getElementById("budget-start").value;
    const endDate = document.getElementById("budget-end").value;

    if (!name || !Number.isFinite(amount) || amount <= 0 || !startDate) {
      message.textContent = "Please enter valid budget information.";
      return;
    }

    if (endDate && endDate < startDate) {
      message.textContent = "End date cannot be before start date.";
      return;
    }

    if (period === "custom" && !endDate) {
      message.textContent = "Please choose an end date for a custom budget.";
      return;
    }

    const budgets = getBudgets();

    budgets.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
      name,
      wallet,
      amount,
      currency,
      period,
      startDate,
      endDate,
      createdAt: new Date().toISOString()
    });

    saveBudgets(budgets);
    form.reset();

    message.textContent = "Budget created successfully!";
    renderBudgets();
  });

  renderBudgets();
});
