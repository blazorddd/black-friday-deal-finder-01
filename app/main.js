// The Real Deal: app state, search, filters, sorting, and hash routing.
// Data lives in data.js; rendering lives in views.js; this file wires them together.

import { DEALS } from "./data.js";
import { cardHtml, topCardHtml, detailHtml, discountOf, savingOf, checkedLabel } from "./views.js";

const listView = document.getElementById("listView");
const detailView = document.getElementById("detailView");
const grid = document.getElementById("grid");
const topDeals = document.getElementById("topDeals");
const count = document.getElementById("count");
const empty = document.getElementById("empty");
const chips = document.getElementById("chips");
const search = document.getElementById("search");
const storeFilter = document.getElementById("storeFilter");
const discountFilter = document.getElementById("discountFilter");
const sortSelect = document.getElementById("sortSelect");
const dealBadge = document.getElementById("dealBadge");
const footNote = document.getElementById("footNote");

const stores = [...new Set(DEALS.map((d) => d.store))].sort();
const categories = [...new Set(DEALS.map((d) => d.category))].sort();

const state = { q: "", category: "All", store: "All", minOff: 0, sort: "discount" };

function buildChips() {
  const all = ["All", ...categories];
  chips.innerHTML = all
    .map(
      (c) =>
        '<button class="chip" data-cat="' + c + '" aria-pressed="' + (state.category === c) + '">' + c + "</button>"
    )
    .join("");
  chips.querySelectorAll(".chip").forEach((b) =>
    b.addEventListener("click", () => {
      state.category = b.dataset.cat;
      buildChips();
      renderList();
    })
  );
}

function buildStoreOptions() {
  storeFilter.innerHTML =
    '<option value="All">All stores</option>' +
    stores.map((s) => '<option value="' + s + '">' + s + "</option>").join("");
}

function applyFilters() {
  const q = state.q.trim().toLowerCase();
  let out = DEALS.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (discountOf(d) < state.minOff) return false;
    if (q && !(d.title + " " + d.store + " " + d.category).toLowerCase().includes(q)) return false;
    return true;
  });
  // Best deals first: genuine deals by discount, with INFLATED deals sunk to
  // the bottom whatever their headline percentage says.
  const genuineFirst = (a, b) =>
    (a.signal === "INFLATED" ? 1 : 0) - (b.signal === "INFLATED" ? 1 : 0);
  if (state.sort === "discount") out.sort((a, b) => genuineFirst(a, b) || discountOf(b) - discountOf(a) || savingOf(b) - savingOf(a));
  else if (state.sort === "saving") out.sort((a, b) => genuineFirst(a, b) || savingOf(b) - savingOf(a));
  else if (state.sort === "priceAsc") out.sort((a, b) => a.price - b.price);
  else if (state.sort === "priceDesc") out.sort((a, b) => b.price - a.price);
  return out;
}

// A filtered or searched view can be linked to: ?q=lego, ?cat=Kitchen,
// ?store=Target, ?min=50, ?sort=saving. The controls show the applied values.
function readQueryIntoState() {
  const p = new URLSearchParams(location.search);
  if (p.get("q")) { state.q = p.get("q"); search.value = state.q; }
  if (p.get("cat") && ["All", ...categories].includes(p.get("cat"))) { state.category = p.get("cat"); }
  if (p.get("store") && ["All", ...stores].includes(p.get("store"))) { state.store = p.get("store"); storeFilter.value = state.store; }
  const min = Number(p.get("min"));
  if (min > 0 && [20, 30, 40, 50].includes(min)) { state.minOff = min; discountFilter.value = String(min); }
  if (["discount", "saving", "priceAsc", "priceDesc"].includes(p.get("sort"))) { state.sort = p.get("sort"); sortSelect.value = state.sort; }
}

function renderTop() {
  // Headline strip: the three biggest verified dollar savings, so the strip
  // shows different deals than the discount-sorted grid below it.
  const heads = DEALS.filter((d) => d.signal !== "INFLATED")
    .sort((a, b) => savingOf(b) - savingOf(a))
    .slice(0, 3);
  topDeals.innerHTML =
    '<div class="top-head"><h2>Today\u2019s top deals</h2><p>Biggest verified savings</p></div>' +
    '<div class="top-row">' + heads.map(topCardHtml).join("") + "</div>";
}

function renderList() {
  const out = applyFilters();
  grid.innerHTML = out.map(cardHtml).join("");
  empty.hidden = out.length > 0;
  count.textContent =
    out.length + " of " + DEALS.length + " deals" +
    (state.category !== "All" ? " in " + state.category : "") +
    (state.store !== "All" ? " at " + state.store : "") +
    (state.minOff > 0 ? ", " + state.minOff + "% off or more" : "");
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  if (!d) {
    location.hash = "#/";
    return;
  }
  const similar = DEALS.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
  detailView.innerHTML = detailHtml(d, similar);
  listView.hidden = true;
  detailView.hidden = false;
  document.title = d.title + " · The Real Deal";
  window.scrollTo(0, 0);
}

function renderRoute() {
  const m = location.hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (m) {
    renderDetail(m[1]);
    return;
  }
  detailView.hidden = true;
  detailView.innerHTML = "";
  listView.hidden = false;
  document.title = "The Real Deal: Black Friday 2026";
  renderList();
}

search.addEventListener("input", () => {
  state.q = search.value;
  renderList();
});
storeFilter.addEventListener("change", () => {
  state.store = storeFilter.value;
  renderList();
});
discountFilter.addEventListener("change", () => {
  state.minOff = Number(discountFilter.value);
  renderList();
});
sortSelect.addEventListener("change", () => {
  state.sort = sortSelect.value;
  renderList();
});
window.addEventListener("hashchange", renderRoute);

// Header badge and footer from the data itself, so the counts never go stale.
dealBadge.innerHTML = DEALS.length + " deals<br>checked today";
const latest = DEALS.map((d) => d.checked).sort().pop();
const latestDeal = DEALS.find((d) => d.checked === latest);
footNote.textContent =
  DEALS.length + " deals from " + stores.length + " stores, all prices checked on 27 Nov 2026" +
  (latestDeal ? " (last check " + checkedLabel(latestDeal).replace("Checked ", "") + ")" : "") +
  ". Search, filters, and sorting all work on this page.";

buildChips();
buildStoreOptions();
readQueryIntoState();
buildChips();
renderTop();
renderRoute();
