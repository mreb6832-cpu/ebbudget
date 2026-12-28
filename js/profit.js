
document.addEventListener("DOMContentLoaded", () => {
  const SALES_KEY = "ebbudget_sales";
  const EXPENSES_KEY = "ebbudget_expenses";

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

  function calculateProfit() {
    const sales = readStorage(SALES_KEY);
    const expenses = readStorage(EXPENSES_KEY).filter(
      item => item.wallet === "business"
    );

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
        (sum, item) => sum + Number(item.total || 0), 0
      );

      const costOfGoods = currencySales.reduce(
        (sum, item) => sum + Number(item.costTotal || 0), 0
      );

      const businessExpenses = currencyExpenses.reduce(
        (sum, item) => sum + Number(item.amount || 0), 0
      );

      const grossProfit = revenue - costOfGoods;
      const netProfit = grossProfit - businessExpenses;

      return {
        currency,
        revenue,
        costOfGoods,
        businessExpenses,
        grossProfit,
        netProfit
      };
    });

    return results;
  }

  function renderProfit() {
    const results = calculateProfit();

    const revenueElement = document.getElementById("profit-revenue");
    const costsElement = document.getElementById("profit-costs");
    const grossElement = document.getElementById("gross-profit");
    const netElement = document.getElementById("net-profit");
    const overview = document.getElementById("profit-overview");

    if (results.length === 0) {
      revenueElement.textContent = "0.00";
      costsElement.textContent = "0.00";
      grossElement.textContent = "0.00";
      netElement.textContent = "0.00";
      overview.textContent = "No business sales or expenses recorded yet.";
      return;
    }

    revenueElement.textContent = results
      .map(item => money(item.revenue, item.currency))
      .join(" | ");

    costsElement.textContent = results
      .map(item => money(
        item.costOfGoods + item.businessExpenses,
        item.currency
      ))
      .join(" | ");

    grossElement.textContent = results
      .map(item => money(item.grossProfit, item.currency))
      .join(" | ");

    netElement.textContent = results
      .map(item => money(item.netProfit, item.currency))
      .join(" | ");

    overview.replaceChildren();

    results.forEach(item => {
      const section = document.createElement("div");
      section.className = "stat-card";

      const heading = document.createElement("h3");
      heading.textContent = `${item.currency} Profit Summary`;

      const details = document.createElement("p");
      details.textContent =
        `Revenue: ${money(item.revenue, item.currency)} | ` +
        `Product costs: ${money(item.costOfGoods, item.currency)} | ` +
        `Other business expenses: ${money(item.businessExpenses, item.currency)} | ` +
        `Net profit: ${money(item.netProfit, item.currency)}`;

      section.append(heading, details);
      overview.appendChild(section);
    });

    const note = document.createElement("p");
    note.textContent =
      "Currencies are calculated separately. Sales without a linked inventory product have no recorded product cost.";
    overview.appendChild(note);
  }

  renderProfit();

  window.addEventListener("storage", renderProfit);
});
