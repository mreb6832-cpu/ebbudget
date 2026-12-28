
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("income-form");
  const list = document.getElementById("income-list");
  const message = document.getElementById("income-message");

  const STORAGE_KEY = "ebbudget_income";

  function getIncome() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveIncome(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function renderIncome() {
    const items = getIncome();
    list.replaceChildren();

    if (items.length === 0) {
      list.textContent = "No income recorded yet.";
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
        saveIncome(getIncome().filter(entry => entry.id !== item.id));
        renderIncome();
      });

      card.append(title, amount, details, notes, deleteButton);
      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("income-title").value.trim();
    const amount = Number(document.getElementById("income-amount").value);
    const currency = document.getElementById("income-currency").value;
    const wallet = document.getElementById("income-wallet").value;
    const category = document.getElementById("income-category").value;
    const date = document.getElementById("income-date").value;
    const notes = document.getElementById("income-notes").value.trim();

    if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
      message.textContent = "Please enter valid income details.";
      return;
    }

    const items = getIncome();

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

    saveIncome(items);
    form.reset();
    message.textContent = "Income saved successfully!";
    renderIncome();
  });

  renderIncome();
});
