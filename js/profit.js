
const PROFIT_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const revenueElement = document.getElementById("profit-revenue");
  const costsElement = document.getElementById("profit-costs");
  const grossElement = document.getElementById("gross-profit");
  const netElement = document.getElementById("net-profit");
  const overview = document.getElementById("profit-overview");

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const script = document.createElement("script");
    script.src = new URL(
      "../config/supabase.js",
      PROFIT_SCRIPT_URL
    ).href;

    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => reject(
        new Error("Cannot load Supabase configuration.")
      );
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

  function showError(error) {
    overview.textContent = error.message || "Could not load profit data.";
  }

  try {
    const supabase = await getSupabase();

    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.href = "../login.html";
      return;
    }

    const [salesResult, expensesResult] = await Promise.all([
      supabase.from("sales").select("*"),
      supabase.from("expenses")
        .select("*")
        .eq("wallet", "business")
    ]);

    if (salesResult.error) throw salesResult.error;
    if (expensesResult.error) throw expensesResult.error;

    const sales = salesResult.data || [];
    const expenses = expensesResult.data || [];

    const currencies = new Set([
      ...sales.map(item => item.currency),
      ...expenses.map(item => item.currency)
    ]);

    const results = [...currencies].map(currency => {
      const currencySales = sales.filter(
        item => item.currency === currency
      );

      const currencyExpenses = expenses.filter(
        item => item.currency === currency
      );

      const revenue = currencySales.reduce(
        (sum, item) => sum + Number(item.total || 0),
        0
      );

      const productCosts = currencySales.reduce(
        (sum, item) => sum + Number(item.cost_total || 0),
        0
      );

      const otherExpenses = currencyExpenses.reduce(
        (sum, item) => sum + Number(item.amount || 0),
        0
      );

      const grossProfit = revenue - productCosts;
      const netProfit = grossProfit - otherExpenses;

      return {
        currency,
        revenue,
        productCosts,
        otherExpenses,
        totalCosts: productCosts + otherExpenses,
        grossProfit,
        netProfit
      };
    });

    function display(element, field) {
      if (!element) return;

      element.textContent = results.length
        ? results.map(item =>
            money(item[field], item.currency)
          ).join(" | ")
        : "0.00";
    }

    display(revenueElement, "revenue");
    display(costsElement, "totalCosts");
    display(grossElement, "grossProfit");
    display(netElement, "netProfit");

    overview.replaceChildren();

    if (results.length === 0) {
      overview.textContent =
        "No business sales or expenses recorded yet.";
      return;
    }

    results.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.currency} Profit Summary`;

      const details = document.createElement("div");

      [
        ["Revenue", item.revenue],
        ["Product Costs", item.productCosts],
        ["Other Business Expenses", item.otherExpenses],
        ["Gross Profit", item.grossProfit],
        ["Net Profit", item.netProfit]
      ].forEach(([label, amount]) => {
        const row = document.createElement("p");
        row.textContent = `${label}: ${money(amount, item.currency)}`;
        details.appendChild(row);
      });

      card.append(heading, details);
      overview.appendChild(card);
    });

  } catch (error) {
    showError(error);
  }
});
