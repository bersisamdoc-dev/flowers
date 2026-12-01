"use strict";

// Product content is present in HTML for search engines and visitors without JavaScript.
// Untrusted values are never parsed as HTML, selectors, URLs or executable code.
const $ = (selector) => document.querySelector(selector);
const cards = [...document.querySelectorAll("[data-product]")];
const products = cards.map((card) =>
  Object.freeze({
    id: card.dataset.product,
    category: card.dataset.category,
    name: card.querySelector("h3").textContent,
    type: card.querySelector(".product-category").textContent,
    description: card.querySelector(".product-description").textContent,
    price: Number(card.dataset.price),
    image: card.querySelector("img").getAttribute("src"),
    card,
  }),
);
const productById = new Map(products.map((p) => [p.id, p]));
const money = (value) => `${new Intl.NumberFormat("fr-DZ").format(value)} DA`;
const normalize = (value) =>
  value
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const scrollToCollection = () => $("#collection").scrollIntoView();
const MAX_QUANTITY = 99;
const storageKeys = ["flora-cart", "flora-favorites"];

function stored(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw && raw.length <= 10000 ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
const savedCart = stored(storageKeys[0], {});
// Null-prototype maps and a fixed catalogue allowlist reject unknown/prototype keys.
let cart = Object.create(null);
if (savedCart && typeof savedCart === "object" && !Array.isArray(savedCart)) {
  for (const [id, quantity] of Object.entries(savedCart)) {
    if (
      productById.has(id) &&
      Number.isInteger(quantity) &&
      quantity > 0 &&
      quantity <= MAX_QUANTITY
    )
      cart[id] = quantity;
  }
}
const savedFavorites = stored(storageKeys[1], []);
let favorites = Array.isArray(savedFavorites)
  ? [...new Set(savedFavorites.filter((id) => productById.has(id)))]
  : [];
let currentFilter = "all";
let searchTerm = "";
let expanded = false;
let toastTimer;
let previousFocus;
let detailProductId;

function save() {
  try {
    localStorage.setItem(storageKeys[0], JSON.stringify(cart));
    localStorage.setItem(storageKeys[1], JSON.stringify(favorites));
  } catch {
    /* Private mode/storage restrictions must not break the catalogue. */
  }
}
function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").hidden = false;
  toastTimer = setTimeout(() => {
    $("#toast").hidden = true;
  }, 4200);
}
function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}
function renderProducts() {
  let list = products.filter(
    (p) =>
      (currentFilter === "all" ||
        (currentFilter === "favorites"
          ? favorites.includes(p.id)
          : p.category === currentFilter)) &&
      normalize(`${p.name} ${p.type} ${p.description}`).includes(
        normalize(searchTerm),
      ),
  );
  const sort = $("#sort").value;
  if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  const total = list.length;
  const canExpand =
    currentFilter === "all" && !searchTerm && sort === "featured" && total > 4;
  if (!expanded && canExpand) list = list.slice(0, 4);
  const visibleIds = new Set(list.map((p) => p.id));
  for (const p of products) {
    p.card.hidden = !visibleIds.has(p.id);
    const button = p.card.querySelector("[data-favorite]");
    const selected = favorites.includes(p.id);
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
    button.setAttribute(
      "aria-label",
      `${selected ? "Retirer des" : "Ajouter aux"} favoris : ${p.name}`,
    );
  }
  // Move existing nodes rather than rebuilding HTML; focused controls retain their identity.
  for (const p of list) $("#products").append(p.card);
  $("#empty-state").hidden = total !== 0;
  $("#results-count").textContent =
    `${list.length} plante${list.length > 1 ? "s" : ""} affichée${list.length > 1 ? "s" : ""} sur ${total}`;
  $("#show-more").hidden = !canExpand;
  $("#show-more").textContent = expanded
    ? "Voir l’essentiel ↑"
    : "Découvrir plus de plantes ↓";
  $("#show-more").setAttribute("aria-expanded", String(expanded));
  document.querySelectorAll(".filter").forEach((button) => {
    const active = button.dataset.filter === currentFilter;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  $(".favorites-toggle").setAttribute(
    "aria-pressed",
    String(currentFilter === "favorites"),
  );
  $(".favorite-dot").hidden = favorites.length === 0;
}
function filterBy(filter) {
  if (!["all", "roses", "plantes", "favorites"].includes(filter)) return;
  currentFilter = filter;
  searchTerm = "";
  $("#search").value = "";
  expanded = false;
  renderProducts();
}
function addToCart(id) {
  const p = productById.get(id);
  if (!p) return;
  if ((cart[id] || 0) >= MAX_QUANTITY) {
    toast("La quantité maximale est de 99 par plante.");
    return;
  }
  cart[id] = (cart[id] || 0) + 1;
  save();
  renderCart();
  toast(`${p.name} ajouté au panier`);
}
document
  .querySelectorAll("[data-filter]")
  .forEach((button) =>
    button.addEventListener("click", () => filterBy(button.dataset.filter)),
  );
document
  .querySelectorAll("[data-nav-filter]")
  .forEach((link) =>
    link.addEventListener("click", () => filterBy(link.dataset.navFilter)),
  );
$("#products").addEventListener("click", (event) => {
  const add = event.target.closest("[data-add]");
  const favorite = event.target.closest("[data-favorite]");
  const detail = event.target.closest("[data-detail]");
  if (add) addToCart(add.dataset.add);
  if (detail) openProduct(detail.dataset.detail);
  if (favorite && productById.has(favorite.dataset.favorite)) {
    const id = favorite.dataset.favorite;
    const removing = favorites.includes(id);
    favorites = removing
      ? favorites.filter((value) => value !== id)
      : [...favorites, id];
    save();
    renderProducts();
    if (favorite.closest("[hidden]"))
      $('[data-filter="favorites"]').focus({ preventScroll: true });
    toast(
      removing
        ? "Plante retirée de vos favoris."
        : "Une nouvelle plante dans vos favoris.",
    );
  }
});
$("#sort").addEventListener("change", renderProducts);
$("#show-more").addEventListener("click", () => {
  expanded = !expanded;
  renderProducts();
  if (!expanded) scrollToCollection();
});
$("#view-all").addEventListener("click", () => {
  filterBy("all");
  expanded = true;
  renderProducts();
});
$("#reset-filters").addEventListener("click", () => {
  filterBy("all");
  $('[data-filter="all"]').focus({ preventScroll: true });
});
$(".favorites-toggle").addEventListener("click", () => {
  filterBy(currentFilter === "favorites" ? "all" : "favorites");
  scrollToCollection();
});
function updateSearch() {
  searchTerm = $("#search").value.slice(0, 100).trim();
  currentFilter = "all";
  expanded = true;
  renderProducts();
}
$("#search-toggle").addEventListener("click", () => {
  const panel = $(".search-panel");
  panel.hidden = !panel.hidden;
  $("#search-toggle").setAttribute("aria-expanded", String(!panel.hidden));
  if (!panel.hidden) $("#search").focus();
});
$("#search").addEventListener("input", updateSearch);
function submitSearch() {
  updateSearch();
  scrollToCollection();
}
$("#search").addEventListener("keydown", (event) => {
  if (event.key === "Enter") submitSearch();
});
$("#search-submit").addEventListener("click", submitSearch);
function closeMenu() {
  $(".mobile-nav").hidden = true;
  $(".menu-toggle").setAttribute("aria-expanded", "false");
}
$(".menu-toggle").addEventListener("click", () => {
  const nav = $(".mobile-nav");
  nav.hidden = !nav.hidden;
  $(".menu-toggle").setAttribute("aria-expanded", String(!nav.hidden));
});
document
  .querySelectorAll(".mobile-nav a")
  .forEach((link) => link.addEventListener("click", closeMenu));
window.matchMedia("(min-width: 801px)").addEventListener("change", (event) => {
  if (event.matches) closeMenu();
});

function openProduct(id) {
  const p = productById.get(id);
  if (!p) return;
  detailProductId = id;
  $("#detail-title").textContent = p.name;
  $("#detail-description").textContent = p.description;
  $("#detail-category").textContent = p.type;
  $("#detail-image").src = p.image;
  $("#detail-image").alt = p.name;
  $("#detail-price").textContent = money(p.price);
  const rose = p.category === "roses";
  const olive = id === "olivier";
  $("#detail-sun").textContent = rose
    ? "Soleil, à l’abri des chaleurs extrêmes"
    : "Plein soleil";
  $("#detail-water").textContent = rose
    ? "Régulier au pied, sans eau stagnante"
    : olive
      ? "Modéré, laisser sécher en surface"
      : "Espacé, dans un sol bien drainé";
  $("#detail-tip").textContent = rose
    ? "Le conseil maison : retirez les fleurs fanées et gardez le feuillage sec lors de l’arrosage."
    : "Le conseil maison : privilégiez un pot percé et un substrat drainant. Adaptez les soins à votre climat et à la saison.";
  $("#product-dialog").showModal();
}
$("#detail-add").addEventListener("click", () => {
  addToCart(detailProductId);
  $("#product-dialog").close();
});
function cartTotal() {
  return products.reduce((sum, p) => sum + p.price * (cart[p.id] || 0), 0);
}
function renderCart() {
  const count = Object.values(cart).reduce(
    (sum, quantity) => sum + quantity,
    0,
  );
  $("#cart-count").textContent = count;
  $(".cart-toggle").setAttribute(
    "aria-label",
    `Ouvrir le panier, ${count} article${count > 1 ? "s" : ""}`,
  );
  const fragment = document.createDocumentFragment();
  for (const p of products.filter((p) => cart[p.id])) {
    const item = node("article", "cart-item");
    const image = node("img");
    image.src = p.image;
    image.alt = p.name;
    image.width = 75;
    image.height = 97;
    const info = node("div");
    const quantity = node("div", "quantity");
    for (const delta of [-1, 1]) {
      if (delta === 1) quantity.append(node("span", "", String(cart[p.id])));
      const button = node("button", "", delta === 1 ? "+" : "−");
      button.dataset.quantity = p.id;
      button.dataset.delta = String(delta);
      button.setAttribute(
        "aria-label",
        `${delta === 1 ? "Augmenter" : "Réduire"} la quantité de ${p.name}`,
      );
      button.disabled = delta === 1 && cart[p.id] === MAX_QUANTITY;
      quantity.append(button);
    }
    info.append(
      node("h3", "", p.name),
      node("p", "", money(p.price)),
      quantity,
    );
    const remove = node("button", "remove-item", "×");
    remove.dataset.remove = p.id;
    remove.setAttribute("aria-label", `Retirer ${p.name}`);
    item.append(image, info, remove);
    fragment.append(item);
  }
  if (!count) {
    const empty = node("div", "empty-cart");
    const button = node(
      "button",
      "underlined-link",
      "Explorer la collection ↗",
    );
    button.id = "continue-shopping";
    empty.append(
      node(
        "p",
        "",
        "Votre jardin n’attend que vous. Ajoutez votre première plante.",
      ),
      button,
    );
    fragment.append(empty);
  }
  $("#cart-items").replaceChildren(fragment);
  $("#cart-summary").hidden = !count;
  $("#cart-total").textContent = money(cartTotal());
  $("#shipping-message").textContent =
    cartTotal() >= 12000
      ? "Seuil de livraison offerte atteint (conditions de démonstration)."
      : `Encore ${money(12000 - cartTotal())} pour le seuil de livraison offerte.`;
  $("#checkout-form-container").hidden = true;
}
const background = [
  ...document.querySelectorAll(
    "body > header, body > main, body > footer, body > nav, body > .announcement, body > .search-panel, body > .skip-link",
  ),
];
function openCart() {
  previousFocus = document.activeElement;
  $("#cart-drawer").hidden = false;
  $("#overlay").hidden = false;
  document.body.classList.add("cart-open");
  background.forEach((element) => {
    element.inert = true;
  });
  $("#close-cart").focus();
}
function closeCart() {
  $("#cart-drawer").hidden = true;
  $("#overlay").hidden = true;
  document.body.classList.remove("cart-open");
  background.forEach((element) => {
    element.inert = false;
  });
  $("#checkout-form").reset();
  $("#checkout-form-container").hidden = true;
  if (previousFocus?.isConnected) previousFocus.focus();
}
$(".cart-toggle").addEventListener("click", openCart);
$("#close-cart").addEventListener("click", closeCart);
$("#overlay").addEventListener("click", closeCart);
$("#cart-items").addEventListener("click", (event) => {
  const quantity = event.target.closest("[data-quantity]");
  const remove = event.target.closest("[data-remove]");
  if (quantity && productById.has(quantity.dataset.quantity)) {
    const id = quantity.dataset.quantity;
    const delta = Number(quantity.dataset.delta);
    if (![-1, 1].includes(delta) || !cart[id]) return;
    cart[id] = Math.min(MAX_QUANTITY, cart[id] + delta);
    if (cart[id] <= 0) delete cart[id];
    save();
    renderCart();
    // IDs are from the fixed catalogue, not from user text.
    const replacement = [...document.querySelectorAll("[data-quantity]")].find(
      (button) =>
        button.dataset.quantity === id &&
        button.dataset.delta === String(delta) &&
        !button.disabled,
    );
    (replacement || $("#close-cart")).focus();
  }
  if (remove && productById.has(remove.dataset.remove)) {
    delete cart[remove.dataset.remove];
    save();
    renderCart();
    $("#close-cart").focus();
  }
  if (event.target.closest("#continue-shopping")) {
    closeCart();
    scrollToCollection();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!$("#cart-drawer").hidden) closeCart();
    if (!$(".search-panel").hidden) {
      $(".search-panel").hidden = true;
      $("#search-toggle").setAttribute("aria-expanded", "false");
      $("#search-toggle").focus();
    }
    if (!$(".mobile-nav").hidden) {
      closeMenu();
      $(".menu-toggle").focus();
    }
  }
  if (event.key === "Tab" && !$("#cart-drawer").hidden) {
    const focusable = [
      ...$("#cart-drawer").querySelectorAll("button,input,textarea,a[href]"),
    ].filter((element) => element.getClientRects().length && !element.disabled);
    const first = focusable[0],
      last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});
$("#checkout").addEventListener("click", () => {
  $("#checkout-form-container").hidden = false;
  $("#checkout-form-container").scrollIntoView();
  $("#checkout-form input").focus({ preventScroll: true });
});
$("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!event.target.reportValidity() || !Object.keys(cart).length) return;
  const data = new FormData(event.target);
  // Plain text export only; strip control characters that could spoof document lines.
  const clean = (key, max) =>
    String(data.get(key) || "")
      .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, " ")
      .trim()
      .slice(0, max);
  const lines = products
    .filter((p) => cart[p.id])
    .map((p) => `${cart[p.id]} × ${p.name} — ${money(p.price * cart[p.id])}`);
  const summary = `MAISON FLORA — RÉCAPITULATIF DE DÉMONSTRATION\n\n${lines.join("\n")}\n\nSous-total : ${money(cartTotal())}\nLivraison : ${cartTotal() >= 12000 ? "offerte (conditions de démonstration)" : "frais à confirmer selon la wilaya"}\n\nNom : ${clean("name", 80)}\nTéléphone : ${clean("phone", 20)}\nAdresse : ${clean("address", 400)}\n\nAucune commande transmise. Boutique de démonstration. Prix indicatifs.`;
  const url = URL.createObjectURL(
    new Blob([summary], { type: "text/plain;charset=utf-8" }),
  );
  const link = node("a");
  link.href = url;
  link.download = "maison-flora-recapitulatif.txt";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  event.target.reset();
  toast("Récapitulatif téléchargé. Aucune commande n’a été transmise.");
});
$("#newsletter-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!event.target.reportValidity()) return;
  $("#newsletter-status").textContent =
    "Merci de votre intérêt ! Cette démo ne transmet ni ne conserve votre adresse e-mail.";
  $("#newsletter-status").classList.add("success-message");
  event.target.reset();
  toast("Démonstration : aucune inscription n’a été envoyée.");
});
$("#delivery-info").addEventListener("click", () =>
  $("#info-dialog").showModal(),
);
$("#privacy-info").addEventListener("click", () =>
  $("#privacy-dialog").showModal(),
);
$("#close-info").addEventListener("click", () => $("#info-dialog").close());
document.querySelectorAll("[data-close-dialog]").forEach((button) =>
  button.addEventListener("click", () => {
    const dialog = document.getElementById(button.dataset.closeDialog);
    if (dialog instanceof HTMLDialogElement) dialog.close();
  }),
);
document.querySelectorAll("dialog").forEach((dialog) =>
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  }),
);
$("#clear-local-data").addEventListener("click", () => {
  cart = Object.create(null);
  favorites = [];
  let cleared = true;
  try {
    storageKeys.forEach((key) => localStorage.removeItem(key));
  } catch {
    cleared = false;
  }
  $("#checkout-form").reset();
  renderProducts();
  renderCart();
  $("#privacy-status").textContent = cleared
    ? "Votre panier et vos favoris ont été effacés de ce navigateur."
    : "Sélection effacée en mémoire. Pour vider le stockage, utilisez les réglages de votre navigateur.";
});
$("#year").textContent = new Date().getFullYear();
document.querySelectorAll(".js-control").forEach((element) => {
  element.hidden = false;
});
document.querySelectorAll("[data-detail]").forEach((button) => {
  button.disabled = false;
});
save();
renderProducts();
renderCart();
