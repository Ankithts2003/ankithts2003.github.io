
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

// Answers come from the hosted Space. The API key stays there.
const ASSISTANT_URL = "https://ankithts-ankiths-assistant.hf.space";
const FOLLOW_UP = /\b(that|this|it|those|them|more about|tell me more|what about)\b/i;

const chatPanel = document.querySelector("#chat-panel");
const chatLog = document.querySelector("#chat-log");
const chatEmpty = document.querySelector("#chat-empty");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const chatSend = document.querySelector("#chat-send");
const chatLauncher = document.querySelector("#chat-launcher");
const turns = [];

function setChatOpen(isOpen) {
  if (!chatPanel || !chatLauncher) return;
  chatPanel.hidden = !isOpen;
  chatLauncher.setAttribute("aria-expanded", isOpen ? "true" : "false");
  if (isOpen && chatInput) chatInput.focus();
}

function addBubble(role, text) {
  if (chatEmpty) chatEmpty.hidden = true;
  const row = document.createElement("div");
  row.className = `chat-row ${role}`;
  const bubble = document.createElement("div");
  bubble.className = "chat-bubble";
  bubble.textContent = text;
  row.append(bubble);
  chatLog.append(row);
  chatLog.scrollTop = chatLog.scrollHeight;
  return bubble;
}

function readReply(raw) {
  const blocks = raw.split(/\n\n+/);
  const errorBlock = blocks.find((block) => block.includes("event: error"));
  if (errorBlock) {
    const line = errorBlock.split("\n").find((item) => item.startsWith("data:"));
    const payload = line ? JSON.parse(line.replace(/^data:\s*/, "")) : {};
    const message = String(payload.error || payload.title || "The assistant could not answer.");
    if (/zerogpu|quota|allowance/i.test(message)) {
      return "The free assistant has used today's allowance. It will answer again after the limit resets.";
    }
    return message;
  }
  const complete = blocks.find((block) => block.includes("event: complete")) || raw;
  const line = complete.split("\n").find((item) => item.startsWith("data:"));
  if (!line) throw new Error("The assistant sent an empty reply.");
  const payload = JSON.parse(line.replace(/^data:\s*/, ""));
  const first = Array.isArray(payload) ? payload[0] : payload;
  if (typeof first === "string" && first.trim()) return first;
  if (first && typeof first.content === "string") return first.content;
  return "No reply.";
}

function messageFor(question) {
  const prior = [...turns].reverse().find((turn) => turn.role === "user");
  const short = question.trim().split(/\s+/).length <= 4;
  if (prior && (short || FOLLOW_UP.test(question))) {
    return `${prior.content}\n${question}`;
  }
  return question;
}

async function askAssistant(question) {
  addBubble("user", question);
  const pending = addBubble("assistant", "Thinking…");
  pending.classList.add("chat-typing");
  if (chatSend) chatSend.disabled = true;
  try {
    const opened = await fetch(`${ASSISTANT_URL}/gradio_api/call/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data: [messageFor(question), null] }),
    });
    if (!opened.ok) throw new Error(`The assistant returned ${opened.status}.`);
    const { event_id: eventId } = await opened.json();
    const result = await fetch(`${ASSISTANT_URL}/gradio_api/call/respond/${eventId}`);
    if (!result.ok) throw new Error(`The assistant returned ${result.status}.`);
    const raw = await result.text();
    const reply = readReply(raw);
    pending.textContent = reply;
    pending.classList.remove("chat-typing");
    turns.push({ role: "user", content: question }, { role: "assistant", content: reply });
  } catch (error) {
    pending.textContent = "I could not reach the assistant. Wait a moment and try again.";
    pending.classList.remove("chat-typing");
  } finally {
    if (chatSend) chatSend.disabled = false;
    if (chatInput) chatInput.focus();
    chatLog.scrollTop = chatLog.scrollHeight;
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

document.querySelectorAll(".chat-suggestions button").forEach((button) => {
  button.addEventListener("click", () => askAssistant(button.dataset.prompt));
});

if (chatInput) {
  chatInput.addEventListener("input", () => {
    chatInput.style.height = "auto";
    chatInput.style.height = `${chatInput.scrollHeight}px`;
  });
  chatInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      chatForm?.requestSubmit();
    }
  });
}

if (chatForm) {
  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = chatInput.value.trim();
    if (!question || chatSend.disabled) return;
    chatInput.value = "";
    chatInput.style.height = "auto";
    askAssistant(question);
  });
}
