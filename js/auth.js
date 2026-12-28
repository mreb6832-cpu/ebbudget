
const AUTH_SCRIPT_URL = document.currentScript?.src;

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  async function getSupabase() {
    window.EBBUDGET = window.EBBUDGET || {};

    if (window.EBBUDGET.supabase) {
      return window.EBBUDGET.supabase;
    }

    if (!window.EBBUDGET.supabaseLoading) {
      const script = document.createElement("script");
      script.src = new URL(
        "../config/supabase.js",
        AUTH_SCRIPT_URL
      ).href;

      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () =>
          reject(new Error("Could not load Supabase configuration."));
        document.head.appendChild(script);
      });
    }

    const client = await window.EBBUDGET.supabaseLoading;

    if (!client) {
      throw new Error("Supabase connection is unavailable.");
    }

    return client;
  }

  function showMessage(element, text, success = false) {
    if (!element) return;

    element.textContent = text;
    element.style.color = success ? "#15803d" : "#dc2626";
  }

  // LOGIN
  if (loginForm) {
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();

      const button = loginForm.querySelector('button[type="submit"]');
      const message = document.getElementById("login-message");

      button.disabled = true;
      showMessage(message, "Signing in...");

      try {
        const supabase = await getSupabase();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showMessage(message, "Login successful!", true);
        window.location.href = "dashboard.html";

      } catch (error) {
        showMessage(message, error.message);
      } finally {
        button.disabled = false;
      }
    });
  }

  // REGISTER
  if (registerForm) {
    registerForm.addEventListener("submit", async event => {
      event.preventDefault();

      const button = registerForm.querySelector('button[type="submit"]');
      const message = document.getElementById("register-message");

      button.disabled = true;
      showMessage(message, "Creating your account...");

      try {
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;
        const confirmPassword =
          document.getElementById("confirm-password").value;

        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        const supabase = await getSupabase();

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          window.location.href = "dashboard.html";
        } else {
          showMessage(
            message,
            "Account created! Check your email to confirm your account.",
            true
          );
        }

      } catch (error) {
        showMessage(message, error.message);
      } finally {
        button.disabled = false;
      }
    });
  }
});
