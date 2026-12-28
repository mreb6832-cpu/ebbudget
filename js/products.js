
const PRODUCTS_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("product-form");
  const list = document.getElementById("product-list");
  const message = document.getElementById("product-message");

  if (!form) return;

  let supabase;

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
      PRODUCTS_SCRIPT_URL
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

  async function loadProducts() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.textContent = "No products added yet.";
      return;
    }

    data.forEach(product => {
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
          Number(product.price) - Number(product.cost),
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

      deleteButton.addEventListener("click", async () => {
        if (!confirm(`Delete ${product.name}?`)) return;

        const { error } = await supabase
          .from("products")
          .delete()
          .eq("id", product.id);

        if (error) {
          showMessage(error.message);
          return;
        }

        showMessage("Product deleted successfully.", true);
        await loadProducts();
      });

      card.append(
        name, category, cost, price,
        profit, stock, notes, deleteButton
      );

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

    await loadProducts();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const name = document
        .getElementById("product-name").value.trim();

      const category = document
        .getElementById("product-category").value.trim();

      const cost = Number(
        document.getElementById("product-cost").value
      );

      const price = Number(
        document.getElementById("product-price").value
      );

      const currency =
        document.getElementById("product-currency").value;

      const stock = Number(
        document.getElementById("product-stock").value
      );

      const notes = document
        .getElementById("product-notes").value.trim();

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
        throw new Error("Please enter valid product information.");
      }

      const { error } = await supabase
        .from("products")
        .insert({
          name,
          category,
          cost,
          price,
          currency,
          stock,
          notes: notes || null
        });

      if (error) throw error;

      form.reset();

      showMessage("Product saved to Supabase!", true);
      await loadProducts();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
