
const REPORTS_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("report-filter-form");
  const exportButton = document.getElementById("export-report");
  const summary = document.getElementById("report-summary");
  const transactionsContainer =
    document.getElementById("report-transactions");

  if (!form) return;

  let currentTransactions = [];
  let currentSummary = [];

  function showError(error) {
    summary.textContent = error.message || "Could not generate report.";
  }

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const script = document.createElement("script");
    script.src = new URL(
      "../config/supabase.js",
      REPORTS_SCRIPT_URL
    ).href;

    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error("Cannot load Supabase configuration."));
      document.head.appendChild(script);
    });

    for (let i = 0; i < 200; i++) {
      if (window.EBBUDGET?.supabase) {
        return window.EBBUDGET.supabase;
      }
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    throw new Error("Supabase connection timed out.");
  }

  function money(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(Number(amount));
  }

  function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function getDateRange(period) {
    const today = new Date();
    const start = new Date(today);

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
      end: formatDate(today)
    };
  }

  function getSelectedRange() {
    const period = document.getElementById("report-period").value;

    if (period === "custom") {
      const start = document.getElementById("report-start").value;
      const end = document.getElementById("report-end").value;

      if (!start || !end || end < start) {
        throw new Error("Please select valid report dates.");
      }

      return { start, end };
    }

    return getDateRange(period);
  }

  async function generateReport() {
    summary.textContent = "Generating report...";
    transactionsContainer.textContent = "Loading transactions...";

    const wallet = document.getElementById("report-wallet").value;
    const range = getSelectedRange();

    const supabase = await getSupabase();

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.href = "../login.html";
      return;
    }

    const [incomeResult, expenseResult, salesResult] =
      await Promise.all([
        supabase.from("income").select("*"),
        supabase.from("expenses").select("*"),
        supabase.from("sales").select("*")
      ]);

    if (incomeResult.error) throw incomeResult.error;
    if (expenseResult.error) throw expenseResult.error;
    if (salesResult.error) throw salesResult.error;

    const matchesDate = date => {
      if (!range) return true;
      return date >= range.start && date <= range.end;
    };

    const income = (incomeResult.data || []).filter(item =>
      (wallet === "all" || item.wallet === wallet) &&
      matchesDate(item.transaction_date)
    );

    const expenses = (expenseResult.data || []).filter(item =>
      (wallet === "all" || item.wallet === wallet) &&
      matchesDate(item.transaction_date)
    );

    // Sales are business transactions.
    const sales = (salesResult.data || []).filter(item =>
      wallet !== "personal" && matchesDate(item.sale_date)
    );

    currentTransactions = [
      ...income.map(item => ({
        type: "Income",
        title: item.title,
        amount: Number(item.amount),
        currency: item.currency,
        wallet: item.wallet,
        category: item.category,
        date: item.transaction_date
      })),

      ...expenses.map(item => ({
        type: "Expense",
        title: item.title,
        amount: Number(item.amount),
        currency: item.currency,
        wallet: item.wallet,
        category: item.category,
        date: item.transaction_date
      })),

      ...sales.map(item => ({
        type: "Sale",
        title: item.product_name,
        amount: Number(item.total),
        currency: item.currency,
        wallet: "business",
        category: "Sales",
        date: item.sale_date
      }))
    ].sort((a, b) => b.date.localeCompare(a.date));

    const currencies = new Set([
      ...income.map(item => item.currency),
      ...expenses.map(item => item.currency),
      ...sales.map(item => item.currency)
    ]);

    currentSummary = [...currencies].map(currency => {
      const totalIncome = income
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const totalSales = sales
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.total), 0);

      const totalExpenses = expenses
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const productCosts = sales
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.cost_total || 0), 0);

      const combinedIncome = totalIncome + totalSales;
      const combinedExpenses = totalExpenses + productCosts;

      return {
        currency,
        income: combinedIncome,
        expenses: combinedExpenses,
        sales: totalSales,
        productCosts,
        balance: combinedIncome - combinedExpenses
      };
    });

    renderSummary();
    renderTransactions();
  }

  function renderSummary() {
    const incomeElement = document.getElementById("report-income");
    const expensesElement = document.getElementById("report-expenses");
    const balanceElement = document.getElementById("report-balance");

    incomeElement.textContent = currentSummary.length
      ? currentSummary.map(item =>
          money(item.income, item.currency)
        ).join(" | ")
      : "0.00";

    expensesElement.textContent = currentSummary.length
      ? currentSummary.map(item =>
          money(item.expenses, item.currency)
        ).join(" | ")
      : "0.00";

    balanceElement.textContent = currentSummary.length
      ? currentSummary.map(item =>
          money(item.balance, item.currency)
        ).join(" | ")
      : "0.00";

    summary.replaceChildren();

    if (!currentSummary.length) {
      summary.textContent = "No transactions found for this period.";
      return;
    }

    currentSummary.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.currency} Report`;

      const details = document.createElement("div");

      [
        ["Total Income + Sales", item.income],
        ["Sales Revenue", item.sales],
        ["Total Expenses + Product Costs", item.expenses],
        ["Product Costs", item.productCosts],
        ["Net Balance", item.balance]
      ].forEach(([label, amount]) => {
        const row = document.createElement("p");
        row.textContent = `${label}: ${money(amount, item.currency)}`;
        details.appendChild(row);
      });

      card.append(heading, details);
      summary.appendChild(card);
    });
  }

  function renderTransactions() {
    transactionsContainer.replaceChildren();

    if (!currentTransactions.length) {
      transactionsContainer.textContent = "No transactions found.";
      return;
    }

    currentTransactions.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.type}: ${item.title}`;

      const amount = document.createElement("p");
      amount.textContent =
        `${item.type === "Expense" ? "−" : "+"}` +
        money(item.amount, item.currency);

      const details = document.createElement("p");
      details.textContent =
        `${item.date} • ${item.wallet} wallet • ${item.category}`;

      card.append(heading, amount, details);
      transactionsContainer.appendChild(card);
    });
  }

  function exportCSV() {
    if (!currentSummary.length) {
      alert("Generate a report before exporting.");
      return;
    }

    const rows = [
      [
        "Date",
        "Type",
        "Description",
        "Wallet",
        "Category",
        "Amount",
        "Currency"
      ]
    ];

    currentTransactions.forEach(item => {
      rows.push([
        item.date,
        item.type,
        item.title,
        item.wallet,
        item.category,
        item.amount,
        item.currency
      ]);
    });

    const csv = rows.map(row =>
      row.map(value =>
        `"${String(value ?? "").replace(/"/g, '""')}"`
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

  form.addEventListener("submit", async event => {
    event.preventDefault();

    try {
      await generateReport();
    } catch (error) {
      showError(error);
    }
  });

  exportButton.addEventListener("click", exportCSV);

  try {
    await generateReport();
  } catch (error) {
    showError(error);
  }
});
