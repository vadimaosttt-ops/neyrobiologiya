/* =========================================================
   БАКТЕРИИ · логика мини-игры по § 7
   Исправлено: механика выбора в "Строении"
   ========================================================= */
(() => {
  "use strict";

  const BUILD_PARTS = [
    { id: "capsule",    label: "Слизистая капсула",          x: 12.2, y: 15.2, info: "Слизистая капсула защищает клетку от высыхания и помогает ей прилипать к поверхностям." },
    { id: "wall",       label: "Оболочка",                   x: 12.2, y: 39.1, info: "Плотная оболочка придаёт бактерии форму и защищает её." },
    { id: "membrane",   label: "Цитоплазматическая мембрана", x: 12.2, y: 63.0, info: "Цитоплазматическая мембрана отделяет содержимое клетки от внешней среды и регулирует обмен веществ." },
    { id: "cytoplasm",  label: "Цитоплазма",  x: 87.8, y: 19.6, info: "Внутреннее содержимое клетки. Здесь проходят все процессы жизнедеятельности." },
    { id: "chromosome", label: "Хромосома",   x: 87.8, y: 45.7, info: "Одна хромосома — единственная наследственная структура. Оформленного ядра у бактерии нет." },
    { id: "flagellum",  label: "Жгутик",      x: 87.8, y: 74.0, info: "Жгутик помогает многим бактериям передвигаться." }
  ];

  const FORMS = [
    { img: "cocci.jpg",       answer: "Шаровидные",             note: "Шарики: одиночные, по два, по четыре, цепочками или комочками." },
    { img: "ecoli.jpg",       answer: "Прямые палочковидные",   note: "Прямые палочки." },
    { img: "vibrio.jpg",      answer: "Изогнутые палочковидные", note: "Палочка, изогнутая дугой или запятой (вибрионы)." },
    { img: "spirilla.jpg",    answer: "Закрученные в спираль",  note: "Спиральные палочки (спирохеты)." }
  ];
  const FORM_OPTIONS = ["Шаровидные", "Прямые палочковидные", "Изогнутые палочковидные", "Закрученные в спираль"];

  const BUCKETS = [
    { id: "nature", icon: "🍃", title: "Санитары природы", sub: "разлагают остатки" },
    { id: "useful", icon: "🥛", title: "Помощники человека", sub: "еда и здоровье" },
    { id: "harm",   icon: "⚠️", title: "Вредные бактерии", sub: "болезни и порча" }
  ];
  const ROLE_ITEMS = [
    { id: "r1", bucket: "nature", text: "Разлагают остатки",       img: "compost.jpg" },
    { id: "r2", bucket: "nature", text: "Возвращают соли в почву", img: "silage.jpg" },
    { id: "r3", bucket: "useful", text: "Кефир и простокваша",     img: "kefir.jpg" },
    { id: "r4", bucket: "useful", text: "Сыр, сметана, йогурт",    img: "cheese.jpg" },
    { id: "r5", bucket: "harm",   text: "Туберкулёз, холера",      img: "tb.jpg" },
    { id: "r6", bucket: "harm",   text: "Порча продуктов",         img: "dirtywater.jpg" }
  ];

  const QUESTIONS = [ /* ... ОСТАВЬ СВОИ ВОПРОСЫ БЕЗ ИЗМЕНЕНИЙ ... */
    {
      q: "Кто и в каком году открыл бактерии?",
      options: ["Антони ван Левенгук в 1683 г.", "Роберт Гук в 1665 г.", "Луи Пастер в 1861 г.", "Илья Мечников в 1882 г."],
      correct: "Антони ван Левенгук в 1683 г.",
      explain: "Голландский естествоиспытатель Антони ван Левенгук увидел бактерии в капле воды под сделанным им микроскопом в 1683 году.",
      photo: "leeuwenhoek.jpg"
    },
    // ... вставь остальные 8 вопросов сюда ...
  ];

  const TOTAL = QUESTIONS.length;
  const RING_C = 2 * Math.PI * 96;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function shuffle(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  const state = {
    view: "home",
    build: { placed: {}, selected: null, checked: false },
    form:  { index: 0, answered: false, score: 0, done: false },
    role:  { placed: {}, selected: null, checked: false },
    quiz:  { index: 0, score: 0, answered: false },
    best: 0
  };

  try { state.best = Math.max(0, Math.min(TOTAL, parseInt(localStorage.getItem("bacteria7.best") || "0", 10) || 0)); } catch { /* ignore */ }

  let toastTimer = null;
  function toast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function setView(view) {
    state.view = view;
    $$(".view").forEach((el) => el.classList.toggle("active", el.dataset.view === view));
    $$(".nav button").forEach((b) => b.classList.toggle("active", b.dataset.nav === (view === "result" ? "quiz" : view)));
    const active = $(`.view[data-view="${view}"]`);
    if (active) active.scrollTop = 0;
  }

  function feedback(el, text, isError) {
    if (!el) return;
    el.hidden = false;
    el.classList.toggle("error", !!isError);
    el.innerHTML = `<span>${esc(text)}</span>`;
  }

  /* ... initBackground, confetti, renderCredits оставляем БЕЗ ИЗМЕНЕНИЙ ... */

  /* ---------- станция 1: строение (ИСПРАВЛЕНО) ---------- */
  function renderBuild() {
    $("#zones").innerHTML = BUILD_PARTS.map((p) =>
      `<button class="zone" type="button" data-zone="${p.id}" style="left:${p.x}%;top:${p.y}%">+</button>`
    ).join("");
    $("#buildTray").innerHTML = BUILD_PARTS.map((p) =>
      `<button class="chip" type="button" draggable="true" data-part="${p.id}">${esc(p.label)}</button>`
    ).join("");
    
    // Логика для подписей
    $$("#buildTray .chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        if (state.build.checked) return;
        const partId = chip.dataset.part;
        
        // Если эта подпись уже стоит на какой-то метке - ничего не делаем (надо кликнуть по метке, чтобы снять)
        if (Object.values(state.build.placed).includes(partId)) return;

        if (state.build.selected === partId) {
          state.build.selected = null;
          chip.classList.remove("selected");
        } else {
          state.build.selected = partId;
          $$("#buildTray .chip").forEach((c) => c.classList.remove("selected"));
          chip.classList.add("selected");
        }
      });
      
      chip.addEventListener("dragstart", (e) => {
        if (state.build.checked || Object.values(state.build.placed).includes(chip.dataset.part)) {
          e.preventDefault(); return;
        }
        e.dataTransfer.setData("text/plain", chip.dataset.part);
        e.dataTransfer.effectAllowed = "move";
      });
    });

    // Логика для меток
    $$("#zones .zone").forEach((zone) => {
      zone.addEventListener("click", () => {
        if (state.build.checked) return;
        const zoneId = zone.dataset.zone;

        // Если на метке уже что-то есть - убираем это обратно в трей
        if (state.build.placed[zoneId]) {
          const partId = state.build.placed[zoneId];
          delete state.build.placed[zoneId];
          zone.classList.remove("filled", "correct", "wrong");
          zone.textContent = "+";
          
          const chip = $(`#buildTray .chip[data-part="${partId}"]`);
          if (chip) {
            chip.classList.remove("used", "correct", "wrong");
          }
          updateBuildCount();
          $("#buildCaption").textContent = "Подпись убрана. Выбери другую.";
          return;
        }

        // Если есть выбранная подпись - ставим её
        if (state.build.selected) {
          placePart(zoneId, state.build.selected);
        }
      });

      zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag-over"); });
      zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
      zone.addEventListener("drop", (e) => {
        e.preventDefault(); zone.classList.remove("drag-over");
        const part = e.dataTransfer.getData("text/plain");
        if (part && !state.build.checked) placePart(zone.dataset.zone, part);
      });
    });
  }

  function placePart(zoneId, partId) {
    if (state.build.placed[zoneId] || state.build.checked) return;
    const used = Object.values(state.build.placed);
    if (used.includes(partId)) return; // Защита от дублей

    state.build.placed[zoneId] = partId;
    state.build.selected = null;
    
    const part = BUILD_PARTS.find((p) => p.id === partId);
    const zone = $(`#zones .zone[data-zone="${zoneId}"]`);
    const chip = $(`#buildTray .chip[data-part="${partId}"]`);
    
    zone.textContent = part.label;
    zone.classList.add("filled");
    zone.classList.remove("selected", "drag-over");
    
    chip.classList.add("used");
    chip.classList.remove("selected");
    $$("#buildTray .chip").forEach((c) => c.classList.remove("selected"));
    
    $("#buildCaption").innerHTML = `<b>${esc(part.label)}.</b> ${esc(part.info)}`;
    $("#buildFeedback").hidden = true;
    updateBuildCount();
  }

  // ... остальные функции (checkBuild, updateBuildCount, resetBuild) остаются твоими ...

  /* ... дальше весь остальной твой код (renderGallery, renderForm, answerForm, renderRole, викторина и запуск) БЕЗ ИЗМЕНЕНИЙ ... */
