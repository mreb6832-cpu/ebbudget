
const BUDGET_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("budget-form");
  const list = document.getElementById("budget-list");
  const message = document.getElementById("budget-message");

  if (!form) return;

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const script = document.createElement("script");
    script.src = new URL("../config/supabase.js", BUDGET_SCRIPT_URL).href;

    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () => reject(new Error("Cannot load Supabase."));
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

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#15803d" : "#dc2626";
  }

  function formatMoney(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(amount);
  }

  let supabase;

  async function loadBudgets() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("budgets")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.textContent = "No budgets created yet.";
      return;
    }

    data.forEach(budget => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = budget.name;

      const amount = document.createElement("p");
      amount.textContent = formatMoney(
        Number(budget.amount),
        budget.currency
      );

      const details = document.createElement("p");
      details.textContent =
        `${budget.wallet} wallet • ${budget.period} • ${budget.start_date}`;

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("Delete this budget?")) return;

        const { error } = await supabase
          .from("budgets")
          .delete()
          .eq("id", budget.id);

        if (error) {
          showMessage(error.message);
          return;
        }

        showMessage("Budget deleted successfully.", true);
        await loadBudgets();
      });

      card.append(title, amount, details, deleteButton);
      list.appendChild(card);
    });
  }

  try {
    supabase = await getSupabase();

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      window.location.href = "../login.html";
      return;
    }

    await loadBudgets();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const name = document.getElementById("budget-name").value.trim();
      const wallet = document.getElementById("budget-wallet").value;
      const amount = Number(document.getElementById("budget-amount").value);
      const currency = document.getElementById("budget-currency").value;
      const period = document.getElementById("budget-period").value;
      const startDate = document.getElementById("budget-start").value;
      const endDate = document.getElementById("budget-end").value;

      if (!name || !Number.isFinite(amount) || amount <= 0 || !startDate) {
        throw new Error("Enter valid budget information.");
      }

      if (endDate && endDate < startDate) {
        throw new Error("End date cannot be before start date.");
      }

      const { error } = await supabase
        .from("budgets")
        .insert({
          name,
          wallet,
          amount,
          currency,
          period,
          start_date: startDate,
          end_date: endDate || null
        });

      if (error) throw error;

      form.reset();
      showMessage("Budget saved to Supabase!", true);
      await loadBudgets();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
