
const AUTH_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("login-form");
  const registerForm = document.getElementById("register-form");

  function showMessage(element, text, success = false) {
    if (!element) return;

    element.textContent = text;
    element.style.color = success ? "#15803d" : "#dc2626";
  }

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
          reject(new Error("Cannot load Supabase configuration."));

        document.head.appendChild(script);
      });
    }

    return await window.EBBUDGET.supabaseLoading;
  }

  // Check role and redirect automatically
  async function redirectByRole(supabase, user) {
    const { data, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      throw new Error("Could not verify account role: " + error.message);
    }

    if (!data) {
      throw new Error("Your account role has not been configured.");
    }

    if (data.role === "admin") {
      window.location.replace("admin.html");
    } else {
      window.location.replace("dashboard.html");
    }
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

        const { data, error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        await redirectByRole(supabase, data.user);

      } catch (error) {
        showMessage(message, error.message);
        button.disabled = false;
      }
    });
  }

  // REGISTER
  if (registerForm) {
    registerForm.addEventListener("submit", async event => {
      event.preventDefault();

      const button =
        registerForm.querySelector('button[type="submit"]');

      const message =
        document.getElementById("register-message");

      button.disabled = true;
      showMessage(message, "Creating your account...");

      try {
        const name =
          document.getElementById("name").value.trim();

        const email =
          document.getElementById("email").value.trim();

        const password =
          document.getElementById("password").value;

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

        if (data.session && data.user) {
          await redirectByRole(supabase, data.user);
        } else {
          showMessage(
            message,
            "Account created! Check your email to confirm registration.",
            true
          );
          button.disabled = false;
        }

      } catch (error) {
        showMessage(message, error.message);
        button.disabled = false;
      }
    });
  }
});
