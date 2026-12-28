
const DASHBOARD_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const KEYS = {
    income: "income",
    expenses: "expenses",
    sales: "sales",
    budgets: "budgets"
  };

  function showError(error) {
    console.error("EBBUDGET Dashboard:", error);
    const recent = document.getElementById("recent-transactions");
    if (recent) {
      recent.textContent = error.message || "Could not load dashboard.";
    }
  }

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const script = document.createElement("script");
    script.src = new URL(
      "../config/supabase.js",
      DASHBOARD_SCRIPT_URL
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

  function display(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function formatAmounts(items, field) {
    return items.length
      ? items.map(item => money(item[field], item.currency)).join(" | ")
      : "0.00";
  }

  async function loadDashboard() {
    const supabase = await getSupabase();

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.href = "login.html";
      return;
    }

    const results = await Promise.all([
      supabase.from(KEYS.income).select("*"),
      supabase.from(KEYS.expenses).select("*"),
      supabase.from(KEYS.sales).select("*"),
      supabase.from(KEYS.budgets).select("*")
    ]);

    results.forEach(result => {
      if (result.error) throw result.error;
    });

    const income = results[0].data || [];
    const expenses = results[1].data || [];
    const sales = results[2].data || [];
    const budgets = results[3].data || [];

    const currencies = new Set([
      ...income.map(item => item.currency),
      ...expenses.map(item => item.currency),
      ...sales.map(item => item.currency)
    ]);

    const summaries = [...currencies].map(currency => {
      const totalIncome = income
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const totalSales = sales
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.total), 0);

      const normalExpenses = expenses
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.amount), 0);

      const productCosts = sales
        .filter(item => item.currency === currency)
        .reduce((sum, item) => sum + Number(item.cost_total || 0), 0);

      const totalRevenue = totalIncome + totalSales;
      const totalCosts = normalExpenses + productCosts;

      return {
        currency,
        income: totalRevenue,
        expenses: totalCosts,
        balance: totalRevenue - totalCosts
      };
    });

    display("total-balance", formatAmounts(summaries, "balance"));
    display("total-income", formatAmounts(summaries, "income"));
    display("total-expenses", formatAmounts(summaries, "expenses"));

    // Calculate remaining budget amounts.
    const availableByCurrency = {};

    budgets.forEach(budget => {
      const spent = expenses
        .filter(item =>
          item.currency === budget.currency &&
          item.wallet === budget.wallet &&
          item.transaction_date >= budget.start_date &&
          (!budget.end_date ||
            item.transaction_date <= budget.end_date)
        )
        .reduce((sum, item) => sum + Number(item.amount), 0);

      availableByCurrency[budget.currency] =
        (availableByCurrency[budget.currency] || 0) +
        Math.max(0, Number(budget.amount) - spent);
    });

    const availableAmounts = Object.entries(availableByCurrency)
      .map(([currency, amount]) => money(amount, currency));

    display(
      "available-budget",
      availableAmounts.length ? availableAmounts.join(" | ") : "No budgets yet"
    );

    // Recent transactions.
    const recent = document.getElementById("recent-transactions");

    if (recent) {
      recent.replaceChildren();

      const transactions = [
        ...income.map(item => ({
          title: item.title,
          amount: Number(item.amount),
          currency: item.currency,
          date: item.transaction_date,
          type: "Income"
        })),

        ...expenses.map(item => ({
          title: item.title,
          amount: Number(item.amount),
          currency: item.currency,
          date: item.transaction_date,
          type: "Expense"
        })),

        ...sales.map(item => ({
          title: item.product_name,
          amount: Number(item.total),
          currency: item.currency,
          date: item.sale_date,
          type: "Sale"
        }))
      ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

      if (!transactions.length) {
        recent.textContent = "No transactions yet.";
      }

      transactions.forEach(item => {
        const card = document.createElement("article");
        card.className = "stat-card";

        const title = document.createElement("h3");
        title.textContent = `${item.type}: ${item.title}`;

        const amount = document.createElement("p");
        amount.textContent =
          `${item.type === "Expense" ? "−" : "+"}` +
          money(item.amount, item.currency);

        const date = document.createElement("p");
        date.textContent = item.date;

        card.append(title, amount, date);
        recent.appendChild(card);
      });
    }
  }

  const dateElement = document.getElementById("dashboard-date");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString();
  }

  const logoutButton = document.getElementById("logout-btn");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      try {
        const supabase = await getSupabase();
        await supabase.auth.signOut();
        window.location.href = "login.html";
      } catch (error) {
        showError(error);
      }
    });
  }

  try {
    await loadDashboard();
  } catch (error) {
    showError(error);
  }
});
