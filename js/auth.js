
document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  const CONFIG_URL = new URL("../config/supabase.js", document.currentScript.src).href;

  async function getSupabaseClient() {
    if (window.EBBUDGET?.supabase) {
      return window.EBBUDGET.supabase;
    }

    await new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = CONFIG_URL;

      script.onload = resolve;
      script.onerror = () => reject(
        new Error("Could not load Supabase configuration.")
      );

      document.head.appendChild(script);
    });

    return new Promise((resolve, reject) => {
      let attempts = 0;

      const timer = setInterval(() => {
        if (window.EBBUDGET?.supabase) {
          clearInterval(timer);
          resolve(window.EBBUDGET.supabase);
        } else if (++attempts >= 200) {
          clearInterval(timer);
          reject(new Error("Supabase connection timed out."));
        }
      }, 50);
    });
  }

  function showMessage(element, message, success = false) {
    if (!element) return;

    element.textContent = message;
    element.style.color = success ? "#15803d" : "#dc2626";
  }

  // LOGIN
  if (loginForm) {
    loginForm.addEventListener("submit", async event => {
      event.preventDefault();

      const button = loginForm.querySelector('button[type="submit"]');
      const message = document.getElementById("login-message");

      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;

      button.disabled = true;
      showMessage(message, "Signing in...");

      try {
        const supabase = await getSupabaseClient();

        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        showMessage(message, "Login successful!", true);
        window.location.href = "dashboard.html";

      } catch (error) {
        showMessage(message, error.message || "Login failed.");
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

      const name = document.getElementById("name").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const confirmPassword =
        document.getElementById("confirm-password").value;

      if (password !== confirmPassword) {
        showMessage(message, "Passwords do not match.");
        return;
      }

      button.disabled = true;
      showMessage(message, "Creating your account...");

      try {
        const supabase = await getSupabaseClient();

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
        showMessage(message, error.message || "Registration failed.");
      } finally {
        button.disabled = false;
      }
    });
  }
});
