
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
        reject(new Error("Cannot load Supabase configuration."));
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

    if (!data || data.length === 0) {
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
        `Estimated profit: ${money(sale.profit, sale.currency)}`;

      const details = document.createElement("p");
      details.textContent =
        `${sale.sale_date} • Customer: ${sale.customer || "Not specified"}`;

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "btn";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", async () => {
        if (!confirm("Delete this sale?")) return;

        deleteButton.disabled = true;

        try {
          const { error } = await supabase
            .from("sales")
            .delete()
            .eq("id", sale.id);

          if (error) throw error;

          // Restore stock when the sale was linked to a product.
          if (sale.product_id) {
            const { data: product, error: productError } =
              await supabase
                .from("products")
                .select("id, stock")
                .eq("id", sale.product_id)
                .maybeSingle();

            if (productError) throw productError;

            if (product) {
              const { error: stockError } = await supabase
                .from("products")
                .update({
                  stock: product.stock + sale.quantity
                })
                .eq("id", product.id);

              if (stockError) {
                throw new Error(
                  "Sale deleted, but stock restoration failed: " +
                  stockError.message
                );
              }
            }
          }

          showMessage("Sale deleted successfully.", true);
          await loadSales();

        } catch (error) {
          showMessage(error.message);
        } finally {
          deleteButton.disabled = false;
        }
      });

      card.append(
        title, quantity, total, profit, details, deleteButton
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

    await loadSales();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    let product = null;
    let originalStock = null;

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

      // Find matching inventory product.
      const { data: matches, error: searchError } = await supabase
        .from("products")
        .select("id, name, cost, currency, stock")
        .eq("name", productName)
        .limit(2);

      if (searchError) throw searchError;

      if (matches.length > 1) {
        throw new Error(
          "Multiple products have this name. Use a unique product name."
        );
      }

      product = matches[0] || null;

      let productId = null;
      let unitCost = 0;

      if (product) {
        if (product.currency !== currency) {
          throw new Error(
            "Sale currency must match the product currency."
          );
        }

        if (product.stock < quantity) {
          throw new Error(
            `Not enough stock. Available: ${product.stock}`
          );
        }

        originalStock = product.stock;
        productId = product.id;
        unitCost = Number(product.cost);

        // Reduce inventory.
        const { error: stockError } = await supabase
          .from("products")
          .update({
            stock: product.stock - quantity
          })
          .eq("id", product.id);

        if (stockError) throw stockError;
      }

      const total = quantity * unitPrice;
      const costTotal = quantity * unitCost;
      const profit = total - costTotal;

      // Save sale.
      const { error: saleError } = await supabase
        .from("sales")
        .insert({
          product_id: productId,
          product_name: productName,
          quantity,
          unit_price: unitPrice,
          total,
          unit_cost: unitCost,
          cost_total: costTotal,
          profit,
          currency,
          sale_date: date,
          customer: customer || null,
          notes: notes || null
        });

      if (saleError) {
        // Attempt to restore stock if saving the sale fails.
        if (product && originalStock !== null) {
          await supabase
            .from("products")
            .update({ stock: originalStock })
            .eq("id", product.id);
        }

        throw saleError;
      }

      form.reset();

      showMessage(
        product
          ? "Sale saved! Product stock updated."
          : "Sale saved without linking an inventory product.",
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
