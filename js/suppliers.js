
const SUPPLIERS_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("supplier-form");
  const list = document.getElementById("supplier-list");
  const message = document.getElementById("supplier-message");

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
      SUPPLIERS_SCRIPT_URL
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

  async function loadSuppliers() {
    list.replaceChildren();

    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.textContent = "No suppliers added yet.";
      return;
    }

    data.forEach(supplier => {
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

      deleteButton.addEventListener("click", async () => {
        if (!confirm(`Delete supplier ${supplier.name}?`)) return;

        const { error } = await supabase
          .from("suppliers")
          .delete()
          .eq("id", supplier.id);

        if (error) {
          showMessage(error.message);
          return;
        }

        showMessage("Supplier deleted successfully.", true);
        await loadSuppliers();
      });

      card.append(
        name, company, email, phone, address, notes, deleteButton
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

    await loadSuppliers();

  } catch (error) {
    showMessage(error.message);
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    try {
      const name = document
        .getElementById("supplier-name").value.trim();

      const company = document
        .getElementById("supplier-company").value.trim();

      const email = document
        .getElementById("supplier-email").value.trim();

      const phone = document
        .getElementById("supplier-phone").value.trim();

      const address = document
        .getElementById("supplier-address").value.trim();

      const notes = document
        .getElementById("supplier-notes").value.trim();

      if (!name) {
        throw new Error("Please enter the supplier name.");
      }

      const { error } = await supabase
        .from("suppliers")
        .insert({
          name,
          company: company || null,
          email: email || null,
          phone: phone || null,
          address: address || null,
          notes: notes || null
        });

      if (error) throw error;

      form.reset();
      showMessage("Supplier saved to Supabase!", true);
      await loadSuppliers();

    } catch (error) {
      showMessage(error.message);
    } finally {
      button.disabled = false;
    }
  });
});
