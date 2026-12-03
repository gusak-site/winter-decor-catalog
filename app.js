(() => {
  "use strict";
  const regular = window.CATALOG || [];
  const large = window.LARGE_FIGURES || [];
  const roots = [...regular, ...large];
  const variantsOf = root => root.variants?.length ? root.variants : [root];
  const products = roots.flatMap(variantsOf);
  const parentOf = id => roots.find(root => variantsOf(root).some(v => v.id === id));
  const productById = id => products.find(p => p.id === id);
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = n => new Intl.NumberFormat("ru-RU").format(n) + " ₽";
  const materials = { classic: "Классический пластик", silk: "Silk · шёлковый блеск", compare: "Сравнить оба материала" };
  const categories = ["Все украшения", "На ёлку", "Упаковка", "Ёлочки", "Фигурки", "Миниатюры", "Свет и декор"];
  let selected = {}, category = categories[0], search = "", onlySelected = false;
  let currentRoot = null, currentProduct = null, currentMaterial = "compare";

  try {
    const stored = JSON.parse(localStorage.getItem("winter-selection-v1") || "{}");
    for (const p of products) {
      const item = stored?.[p.id];
      if (item && Object.hasOwn(materials, item.material)) selected[p.id] = {
        quantity: Math.max(1, Math.min(99, Math.floor(Number(item.quantity) || 1))),
        material: item.material
      };
    }
  } catch { /* The catalogue also works with storage disabled. */ }

  const chosen = root => variantsOf(root).some(v => selected[v.id]);
  function priceLines(p) {
    if (p.quoteOnly) return '<span class="individual-price">Индивидуальный расчёт</span>';
    return `<span>Классический <b>от ${money(p.prices.classic)}</b></span><span>Silk · блеск <b>от ${money(p.prices.silk)}</b></span>`;
  }
  function card(root) {
    const isLarge = !!root.quoteOnly;
    const multiple = variantsOf(root).length > 1;
    return `<article class="card${isLarge ? " large-card" : ""}" data-card-id="${root.id}">
      <div class="card-media"><button data-product="${root.id}" aria-label="Рассмотреть: ${esc(root.title)}"><img src="${root.thumbnail || root.images[0]}" alt="${esc(root.title)}" loading="lazy" decoding="async" width="600" height="${isLarge ? 780 : 600}"></button>
      <span class="product-tag">${esc(root.tag || (multiple ? "Несколько вариантов" : root.category))}</span>
      <button class="save" data-save="${root.id}" aria-label="${chosen(root) ? "Убрать из подборки" : "Добавить в подборку"}: ${esc(root.title)}" aria-pressed="${chosen(root)}">${chosen(root) ? "♥" : "♡"}</button></div>
      <div class="card-kicker"><span>${esc(root.category)}</span><span>${esc(root.code)}</span></div>
      <h3><button data-product="${root.id}">${esc(root.title)}</button></h3>
      <p class="card-description">${esc(root.description)}</p>
      <p class="card-unit">${esc(root.unit)}${multiple ? '<small>Размеры, узоры и комплекты — внутри карточки</small>' : ""}</p>
      <div class="card-prices">${priceLines(root)}</div>
      <div class="card-bottom"><span class="card-price">${esc(root.size || "Цвет на выбор")}</span><button class="card-more" data-product="${root.id}">${isLarge ? "Обсудить ↗" : "Подробнее ↗"}</button></div>
    </article>`;
  }
  function renderGrid() {
    const visible = regular.filter(root => {
      const variantText = variantsOf(root).map(v => `${v.title} ${v.size} ${v.unit} ${v.optionLabel}`).join(" ");
      return (category === categories[0] || root.category === category)
        && (!onlySelected || chosen(root))
        && `${root.title} ${root.description} ${root.category} ${variantText}`.toLocaleLowerCase("ru").includes(search);
    });
    $("#grid").innerHTML = visible.length ? visible.map(card).join("") : '<p class="empty">Ничего не найдено. Попробуйте другую категорию или название.</p>';
    $("#result-count").textContent = `В коллекции: ${visible.length} из ${regular.length} дизайнов`;
  }
  function renderLarge() { $("#large-grid").innerHTML = large.map(card).join(""); }
  function persist() {
    try { localStorage.setItem("winter-selection-v1", JSON.stringify(selected)); } catch {}
    $$("[data-count]").forEach(el => { el.textContent = Object.keys(selected).length; });
    $("#selection-bar").hidden = !Object.keys(selected).length;
  }
  function refreshCards() { renderGrid(); renderLarge(); }
  function toggle(id) {
    const root = parentOf(id);
    if (!root) return;
    if (chosen(root)) variantsOf(root).forEach(v => { delete selected[v.id]; });
    else selected[variantsOf(root)[0].id] = { quantity: 1, material: "compare" };
    persist(); refreshCards();
  }

  $("#filters").innerHTML = categories.map((name, i) => `<button data-category="${esc(name)}" class="${i === 0 ? "active" : ""}" aria-pressed="${i === 0}" aria-label="${esc(name)}">${esc(name)} <small>${i === 0 ? regular.length : regular.filter(m => m.category === name).length}</small></button>`).join("");
  $("#filters").addEventListener("click", e => {
    const button = e.target.closest("[data-category]");
    if (!button) return;
    category = button.dataset.category;
    $$("[data-category]").forEach(b => {
      b.classList.toggle("active", b === button); b.setAttribute("aria-pressed", b === button);
    });
    renderGrid();
  });
  $("#search").addEventListener("input", e => { search = e.target.value.trim().toLocaleLowerCase("ru"); renderGrid(); });
  $("#only-selected").addEventListener("click", e => {
    onlySelected = !onlySelected;
    e.currentTarget.setAttribute("aria-pressed", String(onlySelected));
    e.currentTarget.textContent = onlySelected ? "♥ Показываем выбранное" : "♡ Только выбранное";
    renderGrid();
  });

  function renderProduct() {
    const p = currentProduct, group = currentRoot;
    if (!p || !group) return;
    const variants = variantsOf(group);
    $("#product-content").innerHTML = `<div class="product-layout"><div class="product-gallery">
      <a href="${p.images[0]}" target="_blank" rel="noopener noreferrer" id="large-image-link" aria-label="Открыть фотографию в полном размере"><img class="product-main-image" id="product-main" src="${p.images[0]}" alt="${esc(p.title)}"></a>
      <div class="thumbnails" role="group" aria-label="Фотографии">${p.images.map((image, i) => `<button data-image="${image}" class="${i === 0 ? "active" : ""}" aria-label="Фото ${i + 1}" aria-pressed="${i === 0}"><img src="${image}" alt="" loading="lazy"></button>`).join("")}</div></div>
      <div class="product-info"><p class="eyebrow">${esc(group.category)} / ${esc(p.code)}</p><h2>${esc(group.title)}</h2><p>${esc(p.description)}</p>
      ${variants.length > 1 ? `<label class="variant-label" for="product-variant">Выберите размер, узор или комплект</label><select id="product-variant" class="variant-select">${variants.map(v => `<option value="${v.id}" ${v.id === p.id ? "selected" : ""}>${esc(v.optionLabel || v.title)}</option>`).join("")}</select>` : ""}
      <p class="product-unit"><b>${esc(p.unit)}</b>${p.size ? " · " + esc(p.size) : ""}</p>
      ${p.quoteOnly ? '<div class="large-quote"><b>Индивидуальный расчёт</b><p>Обсудим высоту, цвета, оформление и срок изготовления.</p></div>' : `<div class="material-choice" role="group" aria-label="Предпочтительный материал">${Object.entries(materials).map(([key, title]) => `<button data-material="${key}" class="${key === currentMaterial ? "active" : ""}" aria-pressed="${key === currentMaterial}"><span>${esc(title)}</span><span>${key === "compare" ? "Оба варианта" : "от " + money(p.prices[key])}</span></button>`).join("")}</div>`}
      <button id="add-from-product" class="button primary">${selected[p.id] ? "Обновить выбор" : p.quoteOnly ? "Добавить в запрос" : "Добавить в подборку"} ♡</button>
      <p class="price-note">${p.quoteOnly ? "" : "Цена «от» — за указанную комплектацию. Другой размер и дополнительные детали рассчитаем отдельно. "}${esc(p.priceNote || "")}</p>
      ${p.safety ? `<p class="price-note">${esc(p.safety)}</p>` : ""}</div></div>`;
  }
  function openProduct(id) {
    currentRoot = parentOf(id);
    if (!currentRoot) return;
    const variants = variantsOf(currentRoot);
    currentProduct = variants.find(v => selected[v.id]) || variants[0];
    currentMaterial = selected[currentProduct.id]?.material || "compare";
    renderProduct(); $("#product-dialog").showModal();
  }
  document.addEventListener("change", e => {
    if (e.target.id !== "product-variant") return;
    currentProduct = variantsOf(currentRoot).find(v => v.id === e.target.value);
    currentMaterial = selected[currentProduct.id]?.material || currentMaterial;
    renderProduct();
    $("#product-variant")?.focus();
  });
  document.addEventListener("click", e => {
    const product = e.target.closest("[data-product]"); if (product) openProduct(product.dataset.product);
    const save = e.target.closest("[data-save]"); if (save) toggle(save.dataset.save);
    const image = e.target.closest("[data-image]");
    if (image) {
      $("#product-main").src = image.dataset.image; $("#large-image-link").href = image.dataset.image;
      $$("[data-image]").forEach(b => { b.classList.toggle("active", b === image); b.setAttribute("aria-pressed", b === image); });
    }
    const material = e.target.closest("[data-material]");
    if (material) {
      currentMaterial = material.dataset.material;
      $$("[data-material]").forEach(b => { b.classList.toggle("active", b === material); b.setAttribute("aria-pressed", b === material); });
    }
    if (e.target.closest("#add-from-product") && currentProduct) {
      selected[currentProduct.id] = { quantity: selected[currentProduct.id]?.quantity || 1, material: currentMaterial };
      persist(); refreshCards(); $("#product-dialog").close();
    }
    if (e.target.closest("[data-open-selection]")) { renderSelection(); $("#selection-dialog").showModal(); }
  });

  function renderSelection() {
    const items = products.filter(p => selected[p.id]);
    $("#selection-items").innerHTML = items.length ? items.map(p => {
      const item = selected[p.id], parent = parentOf(p.id);
      return `<div class="selection-row"><img src="${p.thumbnail || p.images[0]}" alt="${esc(p.title)}"><div class="selection-row-main">
        <h3>${esc(p.title)}</h3><p class="selection-unit">${esc(p.unit)}${p.size ? " · " + esc(p.size) : ""}${variantsOf(parent).length > 1 ? "<br>" + esc(p.optionLabel || "") : ""}</p>
        <div class="row-controls">${p.quoteOnly ? '<span>Оформление обсудим лично</span>' : `<select data-item-material="${p.id}" aria-label="Материал: ${esc(p.title)}">${Object.entries(materials).map(([key, value]) => `<option value="${key}" ${item.material === key ? "selected" : ""}>${esc(value)}</option>`).join("")}</select>`}
        <label><input data-quantity="${p.id}" type="number" min="1" max="99" inputmode="numeric" value="${item.quantity}" aria-label="Количество: ${esc(p.title)}"> ×</label></div>
        <p class="row-price" data-row-price="${p.id}"></p></div><button class="remove" data-remove="${p.id}" aria-label="Убрать: ${esc(p.title)}">×</button></div>`;
    }).join("") : '<p class="empty">Здесь будут ваши любимые украшения.<br>Добавьте их сердечком в коллекции.</p>';
    $("#send-actions").hidden = !items.length;
    $("#copy-status").textContent = "";
    updateMessage();
  }
  function totals() {
    let low = 0, high = 0, custom = 0, priced = 0;
    for (const p of products.filter(p => selected[p.id])) {
      const item = selected[p.id];
      if (p.quoteOnly) { custom++; continue; }
      priced++;
      low += p.prices[item.material === "compare" ? "classic" : item.material] * item.quantity;
      high += p.prices[item.material === "compare" ? "silk" : item.material] * item.quantity;
    }
    return { low, high, custom, priced };
  }
  function message() {
    const lines = ["Здравствуйте! Хочу обсудить заказ из новогодней коллекции:", ""];
    products.filter(p => selected[p.id]).forEach((p, i) => {
      const item = selected[p.id];
      lines.push(`${i + 1}. ${p.code} · ${p.title}`, `${p.unit}${p.size ? " · " + p.size : ""} × ${item.quantity}`);
      if (p.quoteOnly) lines.push("Стоимость: индивидуальный расчёт.");
      else {
        lines.push(`Материал: ${materials[item.material]}`);
        lines.push(item.material === "compare" ? `Классический: от ${money(p.prices.classic * item.quantity)}, Silk: от ${money(p.prices.silk * item.quantity)}` : `Предварительно: от ${money(p.prices[item.material] * item.quantity)}`);
      }
      lines.push("");
    });
    const note = $("#order-note").value.trim();
    if (note) lines.push("Пожелания: " + note, "");
    const t = totals();
    if (t.priced) lines.push(`По позициям с ценами: от ${money(t.low)}${t.low !== t.high ? " — " + money(t.high) : ""}`, "");
    if (t.custom) lines.push("Ростовые фигуры прошу рассчитать отдельно.", "");
    lines.push("Подтвердите, пожалуйста, итоговую стоимость, цвета и срок изготовления.");
    return lines.join("\n");
  }
  function updateMessage() {
    $("#send-whatsapp").href = "https://wa.me/79388780108?text=" + encodeURIComponent(message());
    for (const p of products.filter(p => selected[p.id])) {
      const el = $(`[data-row-price="${p.id}"]`); if (!el) continue;
      if (p.quoteOnly) { el.textContent = "Индивидуальный расчёт"; continue; }
      const item = selected[p.id];
      el.textContent = item.material === "compare" ? `Классический: от ${money(p.prices.classic * item.quantity)} · Silk: от ${money(p.prices.silk * item.quantity)}` : `От ${money(p.prices[item.material] * item.quantity)} за выбранное количество`;
    }
    const t = totals();
    $("#selection-total").innerHTML = t.priced ? `<span>Предварительный итог по позициям с ценами</span><b>от ${money(t.low)}${t.low !== t.high ? " — " + money(t.high) : ""}</b>${t.custom ? '<small>Плюс ростовые фигуры — индивидуальный расчёт, в эту сумму не включены.</small>' : t.low !== t.high ? '<small>Диапазон зависит от материала у позиций «Сравнить оба».</small>' : ""}` : '<span>Ростовые фигуры</span><b>Индивидуальный расчёт</b><small>Согласуем высоту, оформление и количество.</small>';
  }
  $("#selection-items").addEventListener("change", e => {
    const materialId = e.target.dataset.itemMaterial, quantityId = e.target.dataset.quantity;
    if (materialId && selected[materialId]) selected[materialId].material = Object.hasOwn(materials, e.target.value) ? e.target.value : "compare";
    if (quantityId && selected[quantityId]) {
      const n = Math.min(99, Math.max(1, Math.floor(Number(e.target.value) || 1)));
      selected[quantityId].quantity = n; e.target.value = n;
    }
    persist(); updateMessage();
  });
  $("#selection-items").addEventListener("click", e => {
    const remove = e.target.closest("[data-remove]"); if (!remove) return;
    delete selected[remove.dataset.remove]; persist(); refreshCards(); renderSelection();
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
  $$("dialog").forEach(dialog => {
    $(".close", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  });
  const stats = window.CATALOG_STATS;
  if (stats) $(".collection-stats").textContent = `${stats.designs} разных дизайнов · ${stats.tree} на ёлку · ${stats.large} ростовые фигуры`;
  persist(); refreshCards();
})();
