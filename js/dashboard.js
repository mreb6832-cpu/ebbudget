
document.addEventListener("DOMContentLoaded", () => {
  const KEYS = {
    income: "ebbudget_income",
    expenses: "ebbudget_expenses",
    sales: "ebbudget_sales",
    budgets: "ebbudget_budgets"
  };

  function readData(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  }

  function money(amount, currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency
      }).format(amount);
    } catch {
      return `${amount.toFixed(2)} ${currency}`;
    }
  }

  function renderDashboard() {
    const income = readData(KEYS.income);
    const expenses = readData(KEYS.expenses);
    const sales = readData(KEYS.sales);
    const budgets = readData(KEYS.budgets);

    const currencies = new Set([
      ...income.map(item => item.currency),
      ...expenses.map(item => item.currency),
      ...sales.map(item => item.currency),
      ...budgets.map(item => item.currency)
    ]);

    const summaries = [...currencies].map(currency => {
      const totalIncome = income
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

      const totalSales = sales
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.total || 0), 0);

      const totalExpenses = expenses
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

      const totalIncomeAndSales = totalIncome + totalSales;

      return {
        currency,
        income: totalIncomeAndSales,
        expenses: totalExpenses,
        balance: totalIncomeAndSales - totalExpenses
      };
    });

    function display(id, field) {
      const element = document.getElementById(id);
      if (!element) return;

      element.textContent = summaries.length
        ? summaries.map(item =>
            money(item[field], item.currency)
          ).join(" | ")
        : "0.00";
    }

    display("total-balance", "balance");
    display("total-income", "income");
    display("total-expenses", "expenses");

    // Calculate available budgets
    const availableByCurrency = {};

    budgets.forEach(budget => {
      const spent = expenses
        .filter(item =>
          item.currency === budget.currency &&
          item.wallet === budget.wallet &&
          item.date >= budget.startDate &&
          (!budget.endDate || item.date <= budget.endDate)
        )
        .reduce((sum, item) => sum + Number(item.amount || 0), 0);

      availableByCurrency[budget.currency] =
        (availableByCurrency[budget.currency] || 0) +
        Math.max(0, Number(budget.amount) - spent);
    });

    const budgetElement =
      document.getElementById("available-budget");

    if (budgetElement) {
      const entries = Object.entries(availableByCurrency);

      budgetElement.textContent = entries.length
        ? entries.map(([currency, amount]) =>
            money(amount, currency)
          ).join(" | ")
        : "No budgets yet";
    }

    // Recent transactions
    const recent = document.getElementById("recent-transactions");

    if (recent) {
      recent.replaceChildren();

      const transactions = [
        ...income.map(item => ({ ...item, type: "Income" })),
        ...expenses.map(item => ({ ...item, type: "Expense" })),
        ...sales.map(item => ({
          ...item,
          title: item.product,
          amount: item.total,
          wallet: "business",
          type: "Sale"
        }))
      ].sort((a, b) =>
        String(b.date || "").localeCompare(String(a.date || ""))
      ).slice(0, 5);

      if (!transactions.length) {
        recent.textContent = "No transactions yet.";
      }

      transactions.forEach(item => {
        const card = document.createElement("article");
        card.className = "stat-card";

        const title = document.createElement("h3");
        title.textContent = `${item.type}: ${item.title || item.product}`;

        const amount = document.createElement("p");
        amount.textContent =
          `${item.type === "Expense" ? "−" : "+"}` +
          money(Number(item.amount || 0), item.currency);

        const details = document.createElement("p");
        details.textContent =
          `${item.date || ""} • ${item.wallet || "business"} wallet`;

        card.append(title, amount, details);
        recent.appendChild(card);
      });
    }
  }

  // Dashboard date
  const dateElement = document.getElementById("dashboard-date");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString();
  }

  // Logout
  const logoutButton = document.getElementById("logout-btn");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      if (window.EBBUDGET?.supabase) {
        await window.EBBUDGET.supabase.auth.signOut();
      }

      window.location.href = "login.html";
    });
  }

  renderDashboard();

  window.addEventListener("storage", renderDashboard);
});
