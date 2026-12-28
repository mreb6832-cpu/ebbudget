
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("product-form");
  const list = document.getElementById("product-list");
  const message = document.getElementById("product-message");

  const STORAGE_KEY = "ebbudget_products";

  function getProducts() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveProducts(products) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
  }

  function formatMoney(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(amount);
  }

  function renderProducts() {
    const products = getProducts();
    list.replaceChildren();

    if (products.length === 0) {
      list.textContent = "No products added yet.";
      return;
    }

    products.forEach(product => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const name = document.createElement("h3");
      name.textContent = product.name;

      const category = document.createElement("p");
      category.textContent = `Category: ${product.category}`;

      const cost = document.createElement("p");
      cost.textContent =
        `Purchase cost: ${formatMoney(product.cost, product.currency)}`;

      const price = document.createElement("p");
      price.textContent =
        `Selling price: ${formatMoney(product.price, product.currency)}`;

      const profit = document.createElement("p");
      profit.textContent =
        `Potential profit per item: ${formatMoney(
          product.price - product.cost,
          product.currency
        )}`;

      const stock = document.createElement("p");
      stock.textContent = `Stock: ${product.stock}`;

      const notes = document.createElement("p");
      notes.textContent = product.notes || "";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        const updated = getProducts().filter(
          item => item.id !== product.id
        );

        saveProducts(updated);
        renderProducts();
      });

      card.append(
        name,
        category,
        cost,
        price,
        profit,
        stock,
        notes,
        deleteButton
      );

      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("product-name").value.trim();
    const category = document.getElementById("product-category").value.trim();
    const cost = Number(document.getElementById("product-cost").value);
    const price = Number(document.getElementById("product-price").value);
    const currency = document.getElementById("product-currency").value;
    const stock = Number(document.getElementById("product-stock").value);
    const notes = document.getElementById("product-notes").value.trim();

    if (
      !name ||
      !category ||
      !Number.isFinite(cost) ||
      !Number.isFinite(price) ||
      !Number.isInteger(stock) ||
      cost < 0 ||
      price <= 0 ||
      stock < 0
    ) {
      message.textContent = "Please enter valid product information.";
      return;
    }

    const products = getProducts();

    products.push({
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
      name,
      category,
      cost,
      price,
      currency,
      stock,
      notes,
      createdAt: new Date().toISOString()
    });

    saveProducts(products);
    form.reset();

    message.textContent = "Product saved successfully!";
    renderProducts();
  });

  renderProducts();
});
