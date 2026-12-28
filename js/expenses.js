
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("expense-form");
  const list = document.getElementById("expense-list");
  const message = document.getElementById("expense-message");

  const STORAGE_KEY = "ebbudget_expenses";

  function getExpenses() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveExpenses(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function renderExpenses() {
    const items = getExpenses();
    list.replaceChildren();

    if (items.length === 0) {
      list.textContent = "No expenses recorded yet.";
      return;
    }

    items.forEach(item => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = item.title;

      const amount = document.createElement("p");
      amount.textContent = new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: item.currency
      }).format(item.amount);

      const details = document.createElement("p");
      details.textContent =
        `${item.category} • ${item.wallet} wallet • ${item.date}`;

      const notes = document.createElement("p");
      notes.textContent = item.notes || "";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        saveExpenses(
          getExpenses().filter(entry => entry.id !== item.id)
        );
        renderExpenses();
      });

      card.append(title, amount, details, notes, deleteButton);
      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("expense-title").value.trim();
    const amount = Number(
      document.getElementById("expense-amount").value
    );
    const currency = document.getElementById("expense-currency").value;
    const wallet = document.getElementById("expense-wallet").value;
    const category = document.getElementById("expense-category").value;
    const date = document.getElementById("expense-date").value;
    const notes = document.getElementById("expense-notes").value.trim();

    if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
      message.textContent = "Please enter valid expense details.";
      return;
    }

    const items = getExpenses();

    items.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
      title,
      amount,
      currency,
      wallet,
      category,
      date,
      notes,
      createdAt: new Date().toISOString()
    });

    saveExpenses(items);
    form.reset();

    message.textContent = "Expense saved successfully!";
    renderExpenses();
  });

  renderExpenses();
});
