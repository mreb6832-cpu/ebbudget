// EBBUDGET - Main App

document.addEventListener("DOMContentLoaded", () => {
  // Mobile navigation
  const menuBtn = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".navigation");

  if (menuBtn && navigation) {
    menuBtn.addEventListener("click", () => {
      navigation.classList.toggle("active");
    });
  }

  // Current year
  const yearElements = document.querySelectorAll(".current-year");

  yearElements.forEach(element => {
    element.textContent = new Date().getFullYear();
  });

  // Close mobile menu after clicking a link
  document.querySelectorAll(".navigation a").forEach(link => {
    link.addEventListener("click", () => {
      navigation?.classList.remove("active");
    });
  });

  // PWA service worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/pwa/sw.js")
      .catch(error => {
        console.error("PWA registration failed:", error);
      });
  }

  console.log("EBBUDGET initialized successfully.");
});
