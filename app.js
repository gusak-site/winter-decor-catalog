(() => {
  "use strict";
  const models = window.CATALOG || [];
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const categories = ["Все украшения", "На ёлку", "Ёлочки", "Фигурки", "Миниатюры", "Свет и декор"];
  const materials = { classic: "Классический пластик", silk: "Silk · шёлковый блеск", compare: "Сравнить оба материала" };
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let selected = {};
  try {
    const stored = JSON.parse(localStorage.getItem("winter-selection-v1") || "{}");
    for (const m of models) {
      const item = stored?.[m.id];
      if (item && Object.hasOwn(materials, item.material)) selected[m.id] = { quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))), material: item.material };
    }
  } catch { /* Storage is optional; the catalogue works without it. */ }
  let category = categories[0], search = "", onlySelected = false, currentModel = null, currentMaterial = "compare";
  const likeText = n => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(n / 1000) + " тыс.";
  const card = m => `<article class="card">
    <div class="card-media"><button data-product="${m.id}" aria-label="Рассмотреть: ${esc(m.title)}"><img src="${m.images[0]}" alt="${esc(m.title)} — пример исполнения автора ${esc(m.author)}" loading="lazy" decoding="async" width="600" height="600"></button><span class="card-like">♡ ${likeText(m.likes)} на MakerWorld</span><button class="save" data-save="${m.id}" aria-label="${selected[m.id] ? "Убрать из подборки" : "Добавить в подборку"}: ${esc(m.title)}" aria-pressed="${!!selected[m.id]}">${selected[m.id] ? "♥" : "♡"}</button></div>
    <div class="card-kicker"><span>${esc(m.category)}</span><span>№ ${String(models.indexOf(m) + 1).padStart(2, "0")}</span></div>
    <h3><button data-product="${m.id}">${esc(m.title)}</button></h3><p class="card-description">${esc(m.description)}</p><div class="card-bottom"><span class="card-price">Стоимость по запросу<small>Классический / Silk</small></span><button class="card-more" data-product="${m.id}">Подробнее ↗</button></div></article>`;
  function renderGrid() {
    const visible = models.filter(m => (category === categories[0] || m.category === category) && (!onlySelected || selected[m.id]) && `${m.title} ${m.description} ${m.category}`.toLocaleLowerCase("ru").includes(search));
    $("#grid").innerHTML = visible.length ? visible.map(card).join("") : '<p class="empty">Ничего не найдено. Попробуйте другую категорию или название.</p>';
    $("#result-count").textContent = `В коллекции: ${visible.length} из ${models.length}`;
  }
  function persist() {
    try { localStorage.setItem("winter-selection-v1", JSON.stringify(selected)); } catch {}
    $$("[data-count]").forEach(el => { el.textContent = Object.keys(selected).length; });
    $("#selection-bar").hidden = !Object.keys(selected).length;
  }
  function toggle(id) {
    if (selected[id]) delete selected[id]; else selected[id] = { quantity: 1, material: "compare" };
    persist(); renderGrid();
  }
  $("#filters").innerHTML = categories.map((c, i) => `<button data-category="${esc(c)}" class="${i === 0 ? "active" : ""}" aria-pressed="${i === 0}">${esc(c)}</button>`).join("");
  $("#filters").addEventListener("click", e => {
    const button = e.target.closest("[data-category]"); if (!button) return;
    category = button.dataset.category;
    $$("[data-category]").forEach(b => { b.classList.toggle("active", b === button); b.setAttribute("aria-pressed", b === button); });
    renderGrid();
  });
  $("#search").addEventListener("input", e => { search = e.target.value.trim().toLocaleLowerCase("ru"); renderGrid(); });
  $("#only-selected").addEventListener("click", e => {
    onlySelected = !onlySelected;
    e.currentTarget.setAttribute("aria-pressed", String(onlySelected));
    e.currentTarget.textContent = onlySelected ? "♥ Показываем выбранное" : "♡ Только выбранное";
    renderGrid();
  });
  function openProduct(id) {
    const m = models.find(m => m.id === id); if (!m) return;
    currentModel = m; currentMaterial = selected[id]?.material || "compare";
    $("#product-content").innerHTML = `<div class="product-layout"><div class="product-gallery"><a href="${m.images[0]}" target="_blank" rel="noopener noreferrer" id="large-image-link" aria-label="Открыть фотографию в полном размере"><img class="product-main-image" id="product-main" src="${m.images[0]}" alt="${esc(m.title)} — пример автора ${esc(m.author)}"></a><div class="thumbnails" role="group" aria-label="Фотографии">${m.images.map((image, i) => `<button data-image="${image}" class="${i === 0 ? "active" : ""}" aria-label="Фото ${i + 1}" aria-pressed="${i === 0}"><img src="${image}" alt="" loading="lazy"></button>`).join("")}</div></div><div class="product-info"><p class="eyebrow">${esc(m.category)} / ♡ ${likeText(m.likes)}</p><h2>${esc(m.title)}</h2><p>${esc(m.description)}</p><div class="material-choice" role="group" aria-label="Предпочтительный материал">${Object.entries(materials).map(([key, title]) => `<button data-material="${key}" class="${key === currentMaterial ? "active" : ""}" aria-pressed="${key === currentMaterial}"><span>${esc(title)}</span><span>${key === "compare" ? "Два расчёта" : "По запросу"}</span></button>`).join("")}</div><button id="add-from-product" class="button primary">${selected[id] ? "Обновить выбор" : "Добавить в подборку"} ♡</button><p class="source-info">Модель и изображения: ${esc(m.author)}<br><a href="${esc(m.source)}" target="_blank" rel="noopener noreferrer">Оригинал на MakerWorld ↗</a><br>Лайки проверены 03.12.2026.</p><p class="permission-note">Подборка для согласования. Перед заказом подтвердим коммерческое разрешение автора, размер, цвет и стоимость. Фотографии и визуализации показывают авторский пример исполнения.</p>${m.category === "Свет и декор" ? '<p class="permission-note">Только холодная LED-подсветка. Не использовать настоящие свечи. Электроника и дополнительные элементы рассчитываются отдельно.</p>' : ""}</div></div>`;
    $("#product-dialog").showModal();
  }
  document.addEventListener("click", e => {
    const product = e.target.closest("[data-product]"); if (product) openProduct(product.dataset.product);
    const save = e.target.closest("[data-save]"); if (save) toggle(save.dataset.save);
    const image = e.target.closest("[data-image]");
    if (image) { $("#product-main").src = image.dataset.image; $("#large-image-link").href = image.dataset.image; $$("[data-image]").forEach(b => { b.classList.toggle("active", b === image); b.setAttribute("aria-pressed", b === image); }); }
    const material = e.target.closest("[data-material]");
    if (material) { currentMaterial = material.dataset.material; $$("[data-material]").forEach(b => { b.classList.toggle("active", b === material); b.setAttribute("aria-pressed", b === material); }); }
    if (e.target.closest("#add-from-product") && currentModel) {
      selected[currentModel.id] = { quantity: selected[currentModel.id]?.quantity || 1, material: currentMaterial };
      persist(); renderGrid(); $("#product-dialog").close();
    }
    if (e.target.closest("[data-open-selection]")) { renderSelection(); $("#selection-dialog").showModal(); }
  });
  function renderSelection() {
    const items = models.filter(m => selected[m.id]);
    $("#selection-items").innerHTML = items.length ? items.map(m => {
      const item = selected[m.id];
      return `<div class="selection-row"><img src="${m.images[0]}" alt="${esc(m.title)}"><div class="selection-row-main"><h3>${esc(m.title)}</h3><div class="row-controls"><select data-item-material="${m.id}" aria-label="Материал: ${esc(m.title)}">${Object.entries(materials).map(([key, value]) => `<option value="${key}" ${item.material === key ? "selected" : ""}>${esc(value)}</option>`).join("")}</select><label><input data-quantity="${m.id}" type="number" min="1" max="99" inputmode="numeric" value="${item.quantity}" aria-label="Количество: ${esc(m.title)}"> шт.</label></div></div><button class="remove" data-remove="${m.id}" aria-label="Убрать: ${esc(m.title)}">×</button></div>`;
    }).join("") : '<p class="empty">Здесь будут ваши любимые украшения.<br>Добавьте их сердечком в коллекции.</p>';
    $("#send-actions").hidden = !items.length;
    $("#copy-status").textContent = "";
    updateMessage();
  }
  function message() {
    const lines = ["Здравствуйте! Мне понравились украшения из новогодней коллекции. Прошу рассчитать стоимость и подтвердить возможность изготовления:", ""];
    models.filter(m => selected[m.id]).forEach((m, i) => {
      const item = selected[m.id];
      lines.push(`${i + 1}. ${m.title} — ${item.quantity} шт.`, `Материал: ${materials[item.material]}`, m.source, "");
    });
    const note = $("#order-note").value.trim();
    if (note) lines.push("Пожелания: " + note, "");
    lines.push("Подскажите, пожалуйста, варианты цвета, размеры и срок изготовления.");
    return lines.join("\n");
  }
  function updateMessage() { $("#send-whatsapp").href = "https://wa.me/79388780108?text=" + encodeURIComponent(message()); }
  $("#selection-items").addEventListener("change", e => {
    if (e.target.dataset.itemMaterial && selected[e.target.dataset.itemMaterial]) selected[e.target.dataset.itemMaterial].material = Object.hasOwn(materials, e.target.value) ? e.target.value : "compare";
    if (e.target.dataset.quantity && selected[e.target.dataset.quantity]) {
      const quantity = Math.min(99, Math.max(1, Math.floor(Number(e.target.value) || 1)));
      selected[e.target.dataset.quantity].quantity = quantity; e.target.value = quantity;
    }
    persist(); updateMessage();
  });
  $("#selection-items").addEventListener("click", e => {
    const remove = e.target.closest("[data-remove]"); if (!remove) return;
    delete selected[remove.dataset.remove]; persist(); renderGrid(); renderSelection();
  });
  $("#order-note").addEventListener("input", updateMessage);
  $("#copy-selection").addEventListener("click", async () => {
    const text = message();
    try {
      await navigator.clipboard.writeText(text);
      $("#copy-status").textContent = "Список скопирован. Его можно отправить в любом мессенджере.";
    } catch {
      const field = document.createElement("textarea"); field.value = text; $("#send-actions").append(field); field.select();
      const copied = document.execCommand("copy"); field.remove();
      $("#copy-status").textContent = copied ? "Список скопирован." : "Не удалось скопировать. Используйте кнопку WhatsApp.";
    }
  });
  $("#about-sources").addEventListener("click", () => $("#sources-dialog").showModal());
  $$("dialog").forEach(dialog => {
    $(".close", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  });
  persist(); renderGrid();
})();
