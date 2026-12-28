
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("sales-form");
  const list = document.getElementById("sales-list");
  const message = document.getElementById("sales-message");

  const SALES_KEY = "ebbudget_sales";
  const PRODUCTS_KEY = "ebbudget_products";

  function readStorage(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  }

  function saveSales(sales) {
    localStorage.setItem(SALES_KEY, JSON.stringify(sales));
  }

  function formatMoney(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(amount);
  }

  function renderSales() {
    const sales = readStorage(SALES_KEY);
    list.replaceChildren();

    if (sales.length === 0) {
      list.textContent = "No sales recorded yet.";
      return;
    }

    sales.slice().reverse().forEach(sale => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = sale.product;

      const quantity = document.createElement("p");
      quantity.textContent = `Quantity: ${sale.quantity}`;

      const total = document.createElement("p");
      total.textContent =
        `Total: ${formatMoney(sale.total, sale.currency)}`;

      const details = document.createElement("p");
      details.textContent =
        `${sale.date} • Customer: ${sale.customer || "Not specified"}`;

      const profit = document.createElement("p");
      profit.textContent = sale.linkedProduct
        ? `Estimated gross profit: ${formatMoney(sale.profit, sale.currency)}`
        : "Product not linked to inventory.";

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        const updatedSales = readStorage(SALES_KEY)
          .filter(item => item.id !== sale.id);

        saveSales(updatedSales);

        // Restore stock when deleting a sale linked to a product.
        if (sale.linkedProduct) {
          const products = readStorage(PRODUCTS_KEY);
          const product = products.find(
            item => item.id === sale.productId
          );

          if (product) {
            product.stock += sale.quantity;
            localStorage.setItem(
              PRODUCTS_KEY,
              JSON.stringify(products)
            );
          }
        }

        renderSales();
      });

      card.append(title, quantity, total, details, profit, deleteButton);
      list.appendChild(card);
    });
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const productName =
      document.getElementById("sale-product").value.trim();

    const quantity =
      Number(document.getElementById("sale-quantity").value);

    const unitPrice =
      Number(document.getElementById("sale-price").value);

    const currency =
      document.getElementById("sale-currency").value;

    const date =
      document.getElementById("sale-date").value;

    const customer =
      document.getElementById("sale-customer").value.trim();

    const notes =
      document.getElementById("sale-notes").value.trim();

    if (
      !productName ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(unitPrice) ||
      unitPrice <= 0 ||
      !date
    ) {
      message.textContent = "Please enter valid sale information.";
      return;
    }

    const products = readStorage(PRODUCTS_KEY);

    const product = products.find(item =>
      item.name.toLowerCase() === productName.toLowerCase()
    );

    let linkedProduct = false;
    let productId = null;
    let unitCost = 0;

    if (product) {
      if (product.currency !== currency) {
        message.textContent =
          "The sale currency must match the product currency.";
        return;
      }

      if (product.stock < quantity) {
        message.textContent =
          `Not enough stock. Available quantity: ${product.stock}`;
        return;
      }

      product.stock -= quantity;
      productId = product.id;
      unitCost = Number(product.cost);
      linkedProduct = true;

      localStorage.setItem(
        PRODUCTS_KEY,
        JSON.stringify(products)
      );
    }

    const total = quantity * unitPrice;
    const costTotal = quantity * unitCost;

    const sale = {
      id: crypto.randomUUID
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()}`,
      product: productName,
      productId,
      linkedProduct,
      quantity,
      unitPrice,
      total,
      unitCost,
      costTotal,
      profit: total - costTotal,
      currency,
      date,
      customer,
      notes,
      createdAt: new Date().toISOString()
    };

    const sales = readStorage(SALES_KEY);
    sales.push(sale);
    saveSales(sales);

    form.reset();

    message.textContent = linkedProduct
      ? "Sale saved and product stock updated!"
      : "Sale saved. Product was not linked to inventory.";

    renderSales();
  });

  renderSales();
});
