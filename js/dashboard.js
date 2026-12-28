
document.addEventListener("DOMContentLoaded", () => {
  const dateElement = document.getElementById("dashboard-date");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString();
  }

  // Initial dashboard values
  const values = {
    "total-balance": "0.00",
    "total-income": "0.00",
    "total-expenses": "0.00",
    "available-budget": "0.00"
  };

  Object.entries(values).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  });

  // Logout placeholder - authentication will be connected later
  const logoutButton = document.getElementById("logout-btn");

  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      window.location.href = "login.html";
    });
  }
});
