
const INCOME_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("income-form");
  const list = document.getElementById("income-list");
  const message = document.getElementById("income-message");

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
      INCOME_SCRIPT_URL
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

  async function loadIncome() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("income")
      .select("*")
      .order("transaction_date", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.textContent = "No income recorded yet.";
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
        if (!confirm("Delete this income record?")) return;

        const { error } = await supabase
          .from("income")
          .delete()
          .eq("id", item.id);

        if (error) {
          showMessage(error.message);
          return;
        }

        showMessage("Income deleted successfully.", true);
        await loadIncome();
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

    await loadIncome();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const title = document
        .getElementById("income-title").value.trim();

      const amount = Number(
        document.getElementById("income-amount").value
      );

      const currency =
        document.getElementById("income-currency").value;

      const wallet =
        document.getElementById("income-wallet").value;

      const category =
        document.getElementById("income-category").value;

      const date =
        document.getElementById("income-date").value;

      const notes = document
        .getElementById("income-notes").value.trim();

      if (
        !title ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !date
      ) {
        throw new Error("Please enter valid income details.");
      }

      const { error } = await supabase
        .from("income")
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

      showMessage("Income saved to Supabase!", true);
      await loadIncome();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
