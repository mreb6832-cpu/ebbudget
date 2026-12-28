
const ADMIN_SCRIPT_URL = document.currentScript.src;

document.addEventListener("DOMContentLoaded", async () => {
  const usersList = document.getElementById("admin-users-list");
  const searchInput = document.getElementById("admin-user-search");
  const activityList = document.getElementById("admin-activity-list");
  const logoutButton = document.getElementById("admin-logout");
  const exportButton = document.getElementById("admin-export-users");

  let supabase;
  let allUsers = [];

  function showError(message) {
    console.error("EBBUDGET Admin:", message);

    if (activityList) {
      activityList.textContent = message;
    }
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
        ADMIN_SCRIPT_URL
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

  function display(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  }

  function formatDate(value) {
    if (!value) return "Not available";

    return new Date(value).toLocaleDateString();
  }

  // Verify administrator access
  async function verifyAdmin() {
    const { data: authData, error: authError } =
      await supabase.auth.getUser();

    if (authError || !authData.user) {
      window.location.replace("login.html");
      return false;
    }

    const { data: isAdmin, error } = await supabase.rpc(
      "is_ebbudget_admin"
    );

    if (error) {
      throw error;
    }

    if (isAdmin !== true) {
      window.location.replace("dashboard.html");
      return false;
    }

    return true;
  }

  // Load platform statistics
  async function loadStatistics() {
    const { data, error } = await supabase.rpc(
      "admin_dashboard_stats"
    );

    if (error) throw error;

    display("admin-total-users", data.total_users ?? 0);
    display("admin-active-users", data.active_users ?? 0);
    display(
      "admin-total-transactions",
      data.total_transactions ?? 0
    );

    display("admin-platform-status", "Operational");
  }

  // Load registered users
  async function loadUsers() {
    const { data, error } = await supabase.rpc(
      "admin_list_users"
    );

    if (error) throw error;

    allUsers = data || [];

    renderUsers(allUsers);
    renderActivity(allUsers);
  }

  // Display users safely
  function renderUsers(users) {
    usersList.replaceChildren();

    if (!users.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 6;
      cell.textContent = "No users found.";

      row.appendChild(cell);
      usersList.appendChild(row);
      return;
    }

    users.forEach(user => {
      const row = document.createElement("tr");

      const nameCell = document.createElement("td");
      nameCell.textContent = user.email || "Unknown user";

      const emailCell = document.createElement("td");
      emailCell.textContent = user.email || "No email";

      const joinedCell = document.createElement("td");
      joinedCell.textContent = formatDate(user.created_at);

      const roleCell = document.createElement("td");
      roleCell.textContent = user.role || "user";

      const statusCell = document.createElement("td");
      statusCell.textContent = user.email_confirmed_at
        ? "Verified"
        : "Pending verification";

      const actionCell = document.createElement("td");
      actionCell.textContent = "View only";

      row.append(
        nameCell,
        emailCell,
        joinedCell,
        roleCell,
        statusCell,
        actionCell
      );

      usersList.appendChild(row);
    });
  }

  // User search
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      const query = searchInput.value.trim().toLowerCase();

      const filtered = allUsers.filter(user =>
        String(user.email || "").toLowerCase().includes(query)
      );

      renderUsers(filtered);
    });
  }

  // Recent platform activity
  function renderActivity(users) {
    activityList.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Recent Registrations";
    activityList.appendChild(heading);

    const recentUsers = users.slice(0, 5);

    if (!recentUsers.length) {
      activityList.append("No recent registrations.");
      return;
    }

    recentUsers.forEach(user => {
      const item = document.createElement("article");
      item.className = "stat-card";

      const email = document.createElement("h3");
      email.textContent = user.email || "Unknown user";

      const date = document.createElement("p");
      date.textContent = `Joined: ${formatDate(user.created_at)}`;

      item.append(email, date);
      activityList.appendChild(item);
    });
  }

  // Export users to CSV
  function exportUsers() {
    if (!allUsers.length) {
      alert("There are no users to export.");
      return;
    }

    const rows = [
      ["Email", "Role", "Joined", "Last Login", "Verification"]
    ];

    allUsers.forEach(user => {
      rows.push([
        user.email || "",
        user.role || "user",
        user.created_at || "",
        user.last_sign_in_at || "",
        user.email_confirmed_at ? "Verified" : "Pending"
      ]);
    });

    function escapeCSV(value) {
      let text = String(value ?? "");

      if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    const csv = rows
      .map(row => row.map(escapeCSV).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ebbudget-users.csv";
    link.click();

    URL.revokeObjectURL(url);
  }

  // Logout
  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      logoutButton.disabled = true;

      try {
        await supabase.auth.signOut();
        window.location.replace("login.html");
      } catch (error) {
        showError(error.message);
        logoutButton.disabled = false;
      }
    });
  }

  if (exportButton) {
    exportButton.addEventListener("click", exportUsers);
  }

  // INITIALIZE ADMIN PANEL
  try {
    supabase = await getSupabase();

    const authorized = await verifyAdmin();

    if (!authorized) return;

    await Promise.all([
      loadStatistics(),
      loadUsers()
    ]);

  } catch (error) {
    display("admin-platform-status", "Error");
    showError(error.message);
  }
});
