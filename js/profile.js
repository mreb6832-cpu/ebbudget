
const PROFILE_SCRIPT_URL = document.currentScript?.src;

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("profile-form");
  if (!form) return;

  const message = document.getElementById("profile-message");

  function showMessage(text, success = false) {
    message.textContent = text;
    message.style.color = success ? "#15803d" : "#dc2626";
  }

  async function getSupabase() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    const configURL = new URL("../config/supabase.js", PROFILE_SCRIPT_URL);

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = configURL.href;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Cannot load Supabase."));
      document.head.appendChild(script);
    });

    for (let i = 0; i < 100; i++) {
      if (window.EBBUDGET?.supabase) {
        return window.EBBUDGET.supabase;
      }

      await new Promise(resolve => setTimeout(resolve, 50));
    }

    throw new Error("Supabase connection timed out.");
  }

  try {
    const supabase = await getSupabase();

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
      window.location.href = "login.html";
      return;
    }

    const user = data.user;
    const metadata = user.user_metadata || {};

    document.getElementById("profile-name").value =
      metadata.full_name || "";

    document.getElementById("profile-email").value =
      user.email || "";

    document.getElementById("profile-currency").value =
      metadata.preferred_currency || "SEK";

    document.getElementById("wallet-type").value =
      metadata.default_wallet || "personal";

    form.addEventListener("submit", async event => {
      event.preventDefault();

      const button = form.querySelector('button[type="submit"]');
      button.disabled = true;

      try {
        const { error } = await supabase.auth.updateUser({
          data: {
            full_name: document
              .getElementById("profile-name").value.trim(),
            preferred_currency: document
              .getElementById("profile-currency").value,
            default_wallet: document
              .getElementById("wallet-type").value
          }
        });

        if (error) throw error;

        showMessage("Profile updated successfully!", true);

      } catch (error) {
        showMessage(error.message || "Could not update profile.");
      } finally {
        button.disabled = false;
      }
    });

  } catch (error) {
    showMessage(error.message);
  }
});
