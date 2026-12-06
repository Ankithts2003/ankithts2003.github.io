
// Mobile navigation
const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = navLinks.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", isOpen);
  });

  // Close menu after selecting a section
  navLinks.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuButton.setAttribute("aria-expanded", "false");
    });
  });
}

// Automatically update copyright year
const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// The portfolio only opens the hosted assistant. The API key stays on the Space.
const ASSISTANT_URL = "https://ankithts-ankiths-assistant.hf.space";

const chatPanel = document.querySelector("#chat-panel");
const chatFrame = document.querySelector("#chat-frame");
const chatLauncher = document.querySelector("#chat-launcher");

function setChatOpen(isOpen) {
  if (!chatPanel || !chatLauncher) return;
  chatPanel.hidden = !isOpen;
  chatLauncher.setAttribute("aria-expanded", isOpen ? "true" : "false");
  if (isOpen && chatFrame && !chatFrame.getAttribute("src")) {
    chatFrame.src = ASSISTANT_URL;
  }
}

[chatLauncher, document.querySelector("#nav-chat")].forEach((button) => {
  if (!button) return;
  button.addEventListener("click", () => {
    setChatOpen(chatPanel.hidden);
    navLinks?.classList.remove("open");
    menuButton?.setAttribute("aria-expanded", "false");
  });
});

document.querySelector("#chat-close")?.addEventListener("click", () => setChatOpen(false));
