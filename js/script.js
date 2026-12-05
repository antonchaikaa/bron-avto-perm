/* ============================================================
   Игорь · Бронирование кузова — логика сайта
   Чистый JS без зависимостей.
   ============================================================ */
"use strict";

/* ---------- Справочник услуг ---------- */
const SERVICES = {
  complex1:   { title: "Комплекс «Зоны риска» №1",   price: "25 000 ₽" },
  complex2:   { title: "Комплекс «Зоны риска» №2",   price: "от 35 000 ₽" },
  windshield: { title: "Бронирование лобового стекла", price: "от 15 000 ₽" },
  lights:     { title: "Бронирование фар",            price: "от 5 000 ₽" },
  zones:      { title: "Бронирование кузова по зонам", price: "от 5 000 ₽" },
  ceramic:    { title: "Полировка + керамика",         price: "по запросу" },
};

/* ---------- Утилиты ---------- */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ============================================================
   1. Шапка: тень при скролле
   ============================================================ */
const header = $("#site-header");
function onScroll() {
  header.classList.toggle("scrolled", window.scrollY > 8);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

/* ============================================================
   2. Мобильное меню
   ============================================================ */
const burger = $("#burger");
const nav = $("#main-nav");
burger.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  burger.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
});
nav.addEventListener("click", (e) => {
  if (e.target.tagName === "A") {
    nav.classList.remove("open");
    burger.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
  }
});

/* ============================================================
   3. Активный пункт навигации
   ============================================================ */
const navLinks = $$(".main-nav a");
const sections = navLinks
  .map((a) => $(a.getAttribute("href")))
  .filter(Boolean);

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = `#${entry.target.id}`;
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === id));
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);
sections.forEach((s) => navObserver.observe(s));

/* ============================================================
   4. Анимации появления при скролле
   ============================================================ */
const revealObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const delay = el.dataset.delay || 0;
      el.style.setProperty("--reveal-delay", `${delay}ms`);
      el.classList.add("visible");
      obs.unobserve(el);
    });
  },
  { threshold: 0.12 }
);
$$(".reveal").forEach((el) => revealObserver.observe(el));

/* ============================================================
   5. Счётчики в блоке «О мастере»
   ============================================================ */
const IS_PRINT = window.matchMedia("print").matches;

if (!IS_PRINT) {
  const counterObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const target = +el.dataset.count;
        const dur = 1200;
        const start = performance.now();
        el.textContent = "0";
        function tick(now) {
          const p = Math.min((now - start) / dur, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(target * eased);
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        obs.unobserve(el);
      });
    },
    { threshold: 0.6 }
  );
  $$(".stat-num").forEach((el) => counterObserver.observe(el));
}

/* ============================================================
   5.1 FAQ: в печати показываем ответы раскрытыми
   ============================================================ */
function setFaqForPrint(isPrint) {
  $$(".faq-item").forEach((d) => (d.open = isPrint));
}
const printMQ = window.matchMedia("print");
setFaqForPrint(printMQ.matches);
printMQ.addEventListener?.("change", (e) => setFaqForPrint(e.matches));

/* ============================================================
   6. Виджет записи
   ============================================================ */
const form = $("#booking-form");
const successBox = $("#booking-success");
const summary = $("#booking-summary");
const phoneInput = $("#f-phone");
const nameInput = $("#f-name");

const bookingState = {
  service: "complex1",
};

/* --- 6.1 Услуга --- */
function selectService(value) {
  bookingState.service = value;
  const radio = $(`input[name="service"][value="${value}"]`, form);
  if (radio) radio.checked = true;
  updateSummary();
}
form.addEventListener("change", (e) => {
  if (e.target.name === "service") selectService(e.target.value);
});

/* Ссылки «Записаться» на карточках услуг подставляют выбор */
$$("[data-service]").forEach((link) => {
  link.addEventListener("click", () => {
    const svc = link.dataset.service;
    if (SERVICES[svc]) selectService(svc);
  });
});

/* --- 6.2 Сводка --- */
function updateSummary() {
  const s = SERVICES[bookingState.service];
  summary.innerHTML = `<b>${s.title}</b> · ${s.price}`;
  summary.classList.add("visible");
}

/* --- 6.5 Маска телефона +7 (___) ___-__-__ --- */
function formatPhone(input) {
  let digits = input.value.replace(/\D/g, "");
  if (digits.startsWith("8")) digits = "7" + digits.slice(1);
  if (!digits.startsWith("7")) digits = "7" + digits;
  digits = digits.slice(0, 11);

  let out = "+7";
  if (digits.length > 1) out += " (" + digits.slice(1, 4);
  if (digits.length >= 4) out += ") " + digits.slice(4, 7);
  if (digits.length >= 7) out += "-" + digits.slice(7, 9);
  if (digits.length >= 9) out += "-" + digits.slice(9, 11);
  input.value = out;
}
phoneInput.addEventListener("input", () => {
  if (phoneInput.value) formatPhone(phoneInput);
});
phoneInput.addEventListener("focus", () => {
  if (!phoneInput.value) phoneInput.value = "+7";
});

/* --- 6.6 Отправка --- */
function showError(key, show) {
  const el = $(`[data-error-for="${key}"]`, form);
  if (el) el.hidden = !show;
  const input = key === "name" ? nameInput : phoneInput;
  if (input) input.classList.toggle("invalid", show);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();

  const okName = nameInput.value.trim().length >= 2;
  const okPhone = phoneInput.value.replace(/\D/g, "").length === 11;

  showError("name", !okName);
  showError("phone", !okPhone);
  if (!okName || !okPhone) {
    (okName ? phoneInput : nameInput).focus();
    return;
  }

  const s = SERVICES[bookingState.service];
  const full = `«${s.title}» · ${nameInput.value.trim()}, ${phoneInput.value}`;
  $("#success-text").textContent = full;

  // храним заявку локально (прототип — без бэкенда)
  try {
    const list = JSON.parse(localStorage.getItem("bookings") || "[]");
    list.push({ ...bookingState, name: nameInput.value.trim(), phone: phoneInput.value, at: Date.now() });
    localStorage.setItem("bookings", JSON.stringify(list));
  } catch (_) { /* приватный режим — просто игнорируем */ }

  form.hidden = true;
  successBox.hidden = false;
  successBox.scrollIntoView({ behavior: "smooth", block: "center" });
});

$("#again-btn").addEventListener("click", () => {
  successBox.hidden = true;
  form.hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "center" });
});

updateSummary();

/* ============================================================
   7. Лайтбокс галереи
   ============================================================ */
const lightbox = $("#lightbox");
const lbImg = $("#lb-img");
const lbCaption = $("#lb-caption");
const items = $$(".gallery-item");
let lbIndex = 0;

function openLightbox(index) {
  lbIndex = index;
  const item = items[lbIndex];
  lbImg.src = item.dataset.full;
  lbImg.alt = item.querySelector("img").alt;
  lbCaption.textContent = item.querySelector("figcaption").textContent;
  lightbox.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeLightbox() {
  lightbox.hidden = true;
  document.body.style.overflow = "";
}
function lbNav(dir) {
  openLightbox((lbIndex + dir + items.length) % items.length);
}

items.forEach((item, i) => {
  item.addEventListener("click", () => openLightbox(i));
});
$("#lb-close").addEventListener("click", closeLightbox);
$("#lb-prev").addEventListener("click", () => lbNav(-1));
$("#lb-next").addEventListener("click", () => lbNav(1));
lightbox.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});
document.addEventListener("keydown", (e) => {
  if (lightbox.hidden) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowLeft") lbNav(-1);
  if (e.key === "ArrowRight") lbNav(1);
});
