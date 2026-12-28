

const EXPENSE_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("expense-form");
  const list = document.getElementById("expense-list");
  const message = document.getElementById("expense-message");

  if (!form) return;

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#15803d" : "#dc2626";
  }

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const script = document.createElement("script");
    script.src = new URL(
      "../config/supabase.js",
      EXPENSE_SCRIPT_URL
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

  function formatMoney(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(Number(amount));
  }

  let supabase;

  async function loadExpenses() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("expenses")
      .select("*")
      .order("transaction_date", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.textContent = "No expenses recorded yet.";
      return;
    }

    data.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const amount = document.createElement("p");
      amount.textContent = formatMoney(item.amount, item.currency);

      const details = document.createElement("p");
      details.textContent =
        `${item.category} • ${item.wallet} wallet • ${item.transaction_date}`;

      const notes = document.createElement("p");
      notes.textContent = item.notes || "";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("Delete this expense record?")) return;

        const { error } = await supabase
          .from("expenses")
          .delete()
          .eq("id", item.id);

        if (error) {
          showMessage(error.message);
          return;
        }

        showMessage("Expense deleted successfully.", true);
        await loadExpenses();
      });

      card.append(title, amount, details, notes, deleteButton);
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

    await loadExpenses();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const title = document
        .getElementById("expense-title").value.trim();

      const amount = Number(
        document.getElementById("expense-amount").value
      );

      const currency =
        document.getElementById("expense-currency").value;

      const wallet =
        document.getElementById("expense-wallet").value;

      const category =
        document.getElementById("expense-category").value;

      const date =
        document.getElementById("expense-date").value;

      const notes = document
        .getElementById("expense-notes").value.trim();

      if (
        !title ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date
      ) {
        throw new Error("Please enter valid expense details.");
      }

      const { error } = await supabase
        .from("expenses")
        .insert({
          title,
          amount,
          currency,
          wallet,
          category,
          transaction_date: date,
          notes: notes || null
        });

      if (error) throw error;

      form.reset();

      showMessage("Expense saved to Supabase!", true);
      await loadExpenses();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
