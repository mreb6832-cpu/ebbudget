
const SALES_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("sales-form");
  const list = document.getElementById("sales-list");
  const message = document.getElementById("sales-message");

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
      SALES_SCRIPT_URL
    ).href;

    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = () =>
        reject(new Error("Cannot load Supabase."));
      document.head.appendChild(script);
    });

    if (window.EBBUDGET.supabaseLoading) {
      await window.EBBUDGET.supabaseLoading;
    }

    return window.EBBUDGET.supabase;
  }

  function money(amount, currency) {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency
    }).format(Number(amount));
  }

  async function loadSales() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("sales")
      .select("*")
      .order("sale_date", { ascending: false });

    if (error) throw error;

    if (!data.length) {
      list.textContent = "No sales recorded yet.";
      return;
    }

    data.forEach(sale => {
      const card = document.createElement("article");
      card.className = "stat-card";

      const title = document.createElement("h3");
      title.textContent = sale.product_name;

      const quantity = document.createElement("p");
      quantity.textContent = `Quantity: ${sale.quantity}`;

      const total = document.createElement("p");
      total.textContent = `Total: ${money(sale.total, sale.currency)}`;

      const profit = document.createElement("p");
      profit.textContent =
        `Profit: ${money(sale.profit, sale.currency)}`;

      const date = document.createElement("p");
      date.textContent = sale.sale_date;

      card.append(title, quantity, total, profit, date);

      // Linked sale deletion will be enabled after
      // the secure database delete function is added.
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

    await loadSales();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const productName = document
        .getElementById("sale-product").value.trim();

      const quantity = Number(
        document.getElementById("sale-quantity").value
      );

      const unitPrice = Number(
        document.getElementById("sale-price").value
      );

      const currency =
        document.getElementById("sale-currency").value;

      const date =
        document.getElementById("sale-date").value;

      const customer = document
        .getElementById("sale-customer").value.trim();

      const notes = document
        .getElementById("sale-notes").value.trim();

      if (
        !productName ||
        !Number.isInteger(quantity) ||
        quantity < 1 ||
        !Number.isFinite(unitPrice) ||
        unitPrice <= 0 ||
        !date
      ) {
        throw new Error("Please enter valid sale information.");
      }

      // Find the user's inventory product.
      const { data: products, error: searchError } = await supabase
        .from("products")
        .select("id, name")
        .eq("name", productName)
        .limit(2);

      if (searchError) throw searchError;

      if (products.length > 1) {
        throw new Error("Multiple products have this name. Use a unique name.");
      }

      const product = products[0] || null;

      // Save sale and update stock in one database transaction.
      const { error } = await supabase.rpc("record_sale", {
        p_product_id: product?.id || null,
        p_product_name: productName,
        p_quantity: quantity,
        p_unit_price: unitPrice,
        p_currency: currency,
        p_sale_date: date,
        p_customer: customer || null,
        p_notes: notes || null
      });

      if (error) throw error;

      form.reset();

      showMessage(
        "Sale saved successfully! Stock updated.",
        true
      );

      await loadSales();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
