
const appScriptURL = document.currentScript?.src;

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
  document.querySelectorAll(".current-year").forEach(element => {
    element.textContent = new Date().getFullYear();
  });

  // Close mobile menu
  document.querySelectorAll(".navigation a").forEach(link => {
    link.addEventListener("click", () => {
      navigation?.classList.remove("active");
    });
  });

  // Register PWA service worker
  if ("serviceWorker" in navigator && appScriptURL) {
    const workerURL = new URL("../sw.js", appScriptURL);

    navigator.serviceWorker.register(workerURL.href)
      .then(() => console.log("EBBUDGET PWA is ready."))
      .catch(error => console.error("PWA error:", error));
  }
});
