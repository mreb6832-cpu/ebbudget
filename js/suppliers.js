
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("supplier-form");
  const list = document.getElementById("supplier-list");
  const message = document.getElementById("supplier-message");

  const STORAGE_KEY = "ebbudget_suppliers";

  function getSuppliers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveSuppliers(suppliers) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(suppliers));
  }

  function renderSuppliers() {
    const suppliers = getSuppliers();
    list.replaceChildren();

    if (suppliers.length === 0) {
      list.textContent = "No suppliers added yet.";
      return;
    }

    suppliers.forEach(supplier => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const name = document.createElement("h3");
      name.textContent = supplier.name;

      const company = document.createElement("p");
      company.textContent = `Company: ${supplier.company || "Not provided"}`;

      const email = document.createElement("p");
      email.textContent = `Email: ${supplier.email || "Not provided"}`;

      const phone = document.createElement("p");
      phone.textContent = `Phone: ${supplier.phone || "Not provided"}`;

      const address = document.createElement("p");
      address.textContent = `Address: ${supplier.address || "Not provided"}`;

      const notes = document.createElement("p");
      notes.textContent = supplier.notes || "";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        const updated = getSuppliers().filter(
          item => item.id !== supplier.id
        );

        saveSuppliers(updated);
        renderSuppliers();
      });

      card.append(
        name, company, email, phone, address, notes, deleteButton
      );

      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("supplier-name").value.trim();
    const company = document.getElementById("supplier-company").value.trim();
    const email = document.getElementById("supplier-email").value.trim();
    const phone = document.getElementById("supplier-phone").value.trim();
    const address = document.getElementById("supplier-address").value.trim();
    const notes = document.getElementById("supplier-notes").value.trim();

    if (!name) {
      message.textContent = "Please enter the supplier name.";
      return;
    }

    const suppliers = getSuppliers();

    suppliers.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
      name,
      company,
      email,
      phone,
      address,
      notes,
      createdAt: new Date().toISOString()
    });

    saveSuppliers(suppliers);
    form.reset();

    message.textContent = "Supplier saved successfully!";
    renderSuppliers();
  });

  renderSuppliers();
});
