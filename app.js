const STICKERS = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1;
  return {
    id: n,
    src: `./robot-${n}.png`,
    name: `robot-${n}`,
    rarity: n <= 3 ? "обычный" : n <= 6 ? "редкий" : "эпический",
  };
});

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function clampIndex(idx, len) {
  if (len <= 0) return 0;
  return (idx % len + len) % len;
}

function openModal(modalEl) {
  modalEl.classList.add("is-open");
  modalEl.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal(modalEl) {
  modalEl.classList.remove("is-open");
  modalEl.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function setupStickerGrid() {
  const grid = $("#stickerGrid");
  if (!grid) return;

  grid.innerHTML = STICKERS.map((s) => {
    return `
      <button class="tile" type="button" data-sticker-id="${s.id}">
        <span class="tile__shine" aria-hidden="true"></span>
        <div class="tile__imgWrap">
          <img class="tile__img" src="${s.src}" alt="${s.name}" loading="lazy" decoding="async" />
        </div>
        <div class="tile__label">
          <div class="tile__name">${s.name}</div>
        </div>
      </button>
    `;
  }).join("");
}

function setupStickerModal() {
  const modal = $("#stickerModal");
  if (!modal) return;

  const img = $("#modalImg");
  const title = $("#modalTitle");
  const desc = $("#modalDesc");
  const prevBtn = $("#modalPrev");
  const nextBtn = $("#modalNext");

  let currentIdx = 0;

  function render() {
    const s = STICKERS[currentIdx];
    img.src = s.src;
    img.alt = s.name;
    title.textContent = `Стикер: ${s.name}`;
    desc.textContent =
      s.rarity === "эпический"
        ? "Эпический вайб: идеально для акцента в интерфейсе и коротких эмоций."
        : s.rarity === "редкий"
          ? "Редкий вайб: подойдёт для подсказок и маленьких побед на странице."
          : "Базовый вайб: лёгкий, дружелюбный, не отвлекает от контента.";
  }

  function openById(id) {
    const idx = STICKERS.findIndex((s) => s.id === id);
    currentIdx = idx >= 0 ? idx : 0;
    render();
    openModal(modal);
  }

  function step(dir) {
    currentIdx = clampIndex(currentIdx + dir, STICKERS.length);
    render();
  }

  $("#stickerGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest?.("[data-sticker-id]");
    if (!btn) return;
    const id = Number(btn.getAttribute("data-sticker-id"));
    openById(id);
  });

  prevBtn?.addEventListener("click", () => step(-1));
  nextBtn?.addEventListener("click", () => step(1));

  modal.addEventListener("click", (e) => {
    const shouldClose = e.target?.getAttribute?.("data-close") === "true";
    if (shouldClose) closeModal(modal);
  });

  window.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("is-open")) return;
    if (e.key === "Escape") closeModal(modal);
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  });
}

function setupMascot() {
  const bubble = $("#mascotBubble");
  const text = $("#bubbleText");
  const fab = $("#mascotFab");
  const closeBtn = $("#bubbleClose");
  const nextBtn = $("#bubbleNext");
  const feedbackBtn = $("#bubbleFeedback");
  const openFeedbackBtn = $("#openFeedback");

  if (!bubble || !text || !fab) return;

  const lines = [
    "Жми на стикеры — открою карточку с листанием.",
    "Если завис — через 20 секунд покажу pop‑up с формой.",
    "Подсказка: стрелки ← → листают стикеры в модалке.",
    "Хочешь, сделаю версию с чат‑помощником вместо формы?",
  ];
  let lineIdx = 0;

  function setLine(i) {
    lineIdx = clampIndex(i, lines.length);
    text.textContent = lines[lineIdx];
  }

  function toggle(open) {
    const isOpen = bubble.classList.contains("is-open");
    const want = typeof open === "boolean" ? open : !isOpen;
    bubble.classList.toggle("is-open", want);
  }

  fab.addEventListener("click", () => toggle());
  closeBtn?.addEventListener("click", () => toggle(false));
  nextBtn?.addEventListener("click", () => setLine(lineIdx + 1));
  feedbackBtn?.addEventListener("click", () => {
    toggle(false);
    openFeedbackModal({ reason: "mascot" });
  });
  openFeedbackBtn?.addEventListener("click", () => openFeedbackModal({ reason: "nav" }));

  // A gentle first-time nudge.
  setTimeout(() => toggle(true), 900);

  // Close bubble when clicking elsewhere (desktop-friendly).
  document.addEventListener("pointerdown", (e) => {
    const inBubble = e.target.closest?.("#mascotWidget");
    if (!inBubble) toggle(false);
  });
}

let idleTimer = null;
let idleShown = false;

function setupIdlePopup() {
  const tryIdle = $("#tryIdle");
  const scrollTop = $("#scrollTop");
  const closeFeedback = $("#closeFeedback");

  tryIdle?.addEventListener("click", () => {
    idleShown = false;
    openFeedbackModal({ reason: "simulate" });
  });

  scrollTop?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  closeFeedback?.addEventListener("click", () => {
    const modal = $("#feedbackModal");
    if (modal) closeModal(modal);
  });

  const reset = () => {
    if (idleTimer) window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      if (idleShown) return;
      idleShown = true;
      openFeedbackModal({ reason: "idle" });
    }, 20_000);
  };

  ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"].forEach((evt) => {
    window.addEventListener(evt, reset, { passive: true });
  });

  reset();
}

function openFeedbackModal({ reason }) {
  const modal = $("#feedbackModal");
  const hint = $("#formHint");
  if (!modal) return;

  if (hint) {
    hint.textContent =
      reason === "idle"
        ? "Я заметил паузу — могу помочь подсказкой или принять отзыв."
        : reason === "simulate"
          ? "Симуляция: так выглядит pop‑up при бездействии."
          : "Можно оставить короткое сообщение.";
  }

  openModal(modal);
}

function setupFeedbackForm() {
  const modal = $("#feedbackModal");
  const form = $("#feedbackForm");
  const hint = $("#formHint");
  if (!modal || !form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = String(fd.get("name") || "").trim();
    const message = String(fd.get("message") || "").trim();
    if (!message) return;

    if (hint) {
      hint.textContent = `Принято${name ? `, ${name}` : ""}! (Демо: сообщение не отправляется на сервер)`;
    }

    form.reset();
    window.setTimeout(() => closeModal(modal), 900);
  });

  modal.addEventListener("click", (e) => {
    const shouldClose = e.target?.getAttribute?.("data-close") === "true";
    if (shouldClose) closeModal(modal);
  });

  window.addEventListener("keydown", (e) => {
    if (!modal.classList.contains("is-open")) return;
    if (e.key === "Escape") closeModal(modal);
  });
}

function setupFooterYearless() {
  // No-op: intentionally minimal footer for assignment demo.
}

function boot() {
  setupStickerGrid();
  setupStickerModal();
  setupMascot();
  setupIdlePopup();
  setupFeedbackForm();
  setupFooterYearless();
}

document.addEventListener("DOMContentLoaded", boot);

