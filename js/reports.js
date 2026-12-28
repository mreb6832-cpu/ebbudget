
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("report-filter-form");
  const exportButton = document.getElementById("export-report");

  const STORAGE = {
    income: "ebbudget_income",
    expenses: "ebbudget_expenses",
    sales: "ebbudget_sales"
  };

  let currentReport = [];

  function readStorage(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  }

  function money(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(amount);
  }

  function getDateRange(period) {
    const today = new Date();
    const start = new Date(today);
    const end = new Date(today);

    if (period === "week") {
      const day = today.getDay() || 7;
      start.setDate(today.getDate() - day + 1);
    } else if (period === "month") {
      start.setDate(1);
    } else if (period === "year") {
      start.setMonth(0, 1);
    } else {
      return null;
    }

    return {
      start: formatDate(start),
      end: formatDate(end)
    };
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  }

  function generateReport() {
    const wallet = document.getElementById("report-wallet").value;
    const period = document.getElementById("report-period").value;
    const customStart = document.getElementById("report-start").value;
    const customEnd = document.getElementById("report-end").value;

    let range = getDateRange(period);

    if (period === "custom") {
      if (!customStart || !customEnd || customEnd < customStart) {
        alert("Please select valid start and end dates.");
        return;
      }

      range = {
        start: customStart,
        end: customEnd
      };
    }

    const income = readStorage(STORAGE.income);
    const expenses = readStorage(STORAGE.expenses);

    function matches(item) {
      if (wallet !== "all" && item.wallet !== wallet) {
        return false;
      }

      if (range && (
        !item.date ||
        item.date < range.start ||
        item.date > range.end
      )) {
        return false;
      }

      return true;
    }

    const filteredIncome = income.filter(matches);
    const filteredExpenses = expenses.filter(matches);

    const currencies = new Set([
      ...filteredIncome.map(item => item.currency),
      ...filteredExpenses.map(item => item.currency)
    ]);

    currentReport = [...currencies].map(currency => {
      const totalIncome = filteredIncome
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const totalExpenses = filteredExpenses
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      return {
        currency,
        income: totalIncome,
        expenses: totalExpenses,
        balance: totalIncome - totalExpenses
      };
    });

    renderSummary();
    renderTransactions(filteredIncome, filteredExpenses);
  }

  function renderSummary() {
    const incomeElement = document.getElementById("report-income");
    const expensesElement = document.getElementById("report-expenses");
    const balanceElement = document.getElementById("report-balance");
    const summary = document.getElementById("report-summary");

    incomeElement.textContent = currentReport.length
      ? currentReport.map(item =>
          money(item.income, item.currency)
        ).join(" | ")
      : "0.00";

    expensesElement.textContent = currentReport.length
      ? currentReport.map(item =>
          money(item.expenses, item.currency)
        ).join(" | ")
      : "0.00";

    balanceElement.textContent = currentReport.length
      ? currentReport.map(item =>
          money(item.balance, item.currency)
        ).join(" | ")
      : "0.00";

    summary.replaceChildren();

    if (currentReport.length === 0) {
      summary.textContent = "No transactions found for this period.";
      return;
    }

    currentReport.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.currency} Summary`;

      const details = document.createElement("p");
      details.textContent =
        `Income: ${money(item.income, item.currency)} | ` +
        `Expenses: ${money(item.expenses, item.currency)} | ` +
        `Balance: ${money(item.balance, item.currency)}`;

      card.append(heading, details);
      summary.appendChild(card);
    });
  }

  function renderTransactions(income, expenses) {
    const container = document.getElementById("report-transactions");
    container.replaceChildren();

    const transactions = [
      ...income.map(item => ({ ...item, type: "Income" })),
      ...expenses.map(item => ({ ...item, type: "Expense" }))
    ].sort((a, b) => b.date.localeCompare(a.date));

    if (transactions.length === 0) {
      container.textContent = "No transactions found.";
      return;
    }

    transactions.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.type}: ${item.title}`;

      const amount = document.createElement("p");
      amount.textContent = money(item.amount, item.currency);

      const details = document.createElement("p");
      details.textContent =
        `${item.date} • ${item.wallet} wallet • ${item.category}`;

      card.append(heading, amount, details);
      container.appendChild(card);
    });
  }

  function exportCSV() {
    if (currentReport.length === 0) {
      alert("Generate a report before exporting.");
      return;
    }

    const rows = [
      ["Currency", "Total Income", "Total Expenses", "Balance"]
    ];

    currentReport.forEach(item => {
      rows.push([
        item.currency,
        item.income,
        item.expenses,
        item.balance
      ]);
    });

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value).replace(/"/g, '""')}"`
      ).join(",")
    ).join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ebbudget-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    generateReport();
  });

  exportButton.addEventListener("click", exportCSV);

  generateReport();
});
