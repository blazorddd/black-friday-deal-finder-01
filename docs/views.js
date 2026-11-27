// Rendering for The Real Deal: deal cards, the top-deals strip, and the detail page.
// All prices are numbers in USD; discount is derived from price and was so the
// numbers on screen always add up.

export const CATEGORY_COLORS = {
  Electronics: "#1d4ed8",
  Audio: "#7c3aed",
  Home: "#059669",
  Kitchen: "#d97706",
  Toys: "#be185d",
  Fashion: "#c8102e",
  Beauty: "#0e7490",
  Fitness: "#65a30d",
};

export const SIGNAL_CLASS = {
  "NEW LOW": "signal-newlow",
  "STRONG DEAL": "signal-strong",
  FAIR: "signal-fair",
  INFLATED: "signal-inflated",
};

export function money(n) {
  return "$" + n.toFixed(2).replace(/\.00$/, "");
}

export function discountOf(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function savingOf(d) {
  return d.was - d.price;
}

export function initials(category) {
  return category
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function checkedLabel(d) {
  // checked is an ISO UTC timestamp; show a short human label.
  const t = new Date(d.checked);
  const day = t.getUTCDate();
  const mon = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][t.getUTCMonth()];
  const hh = String(t.getUTCHours()).padStart(2, "0");
  const mm = String(t.getUTCMinutes()).padStart(2, "0");
  return "Checked " + day + " " + mon + " " + hh + ":" + mm + " UTC";
}

function signalChip(d) {
  return '<span class="signal ' + SIGNAL_CLASS[d.signal] + '">' + d.signal + "</span>";
}

export function cardHtml(d) {
  const color = CATEGORY_COLORS[d.category] || "#333333";
  return (
    '<a class="card" href="#/deal/' + d.id + '">' +
    '<div class="card-top">' +
    '<span class="cat-block" style="background:' + color + '">' + initials(d.category) + "</span>" +
    '<div><div class="card-name">' + d.title + "</div>" +
    '<div class="card-meta">' + d.store + " · " + d.category + "</div></div>" +
    "</div>" +
    '<div class="card-body">' +
    '<div class="price-row"><span class="price">' + money(d.price) + "</span>" +
    '<span class="was"><s>' + money(d.was) + "</s></span>" +
    '<span class="off">-' + discountOf(d) + "%</span></div>" +
    signalChip(d) +
    '<div class="checked">' + checkedLabel(d) + "</div>" +
    '<span class="store-link">View at ' + d.store + " &rarr;</span>" +
    "</div></a>"
  );
}

export function topCardHtml(d) {
  return (
    '<a class="top-card" href="#/deal/' + d.id + '">' +
    '<div class="deal-name">' + d.title + "</div>" +
    '<div class="deal-store">' + d.store + " · " + d.category + "</div>" +
    '<div class="deal-price">' + money(d.price) + "<s>" + money(d.was) + "</s></div>" +
    '<span class="deal-off">-' + discountOf(d) + "% · " + d.signal + "</span>" +
    "</a>"
  );
}

// A small honest price chart: the usual price and the sale price, with the
// previous low marked only when a source actually stated one. No invented points.
export function priceChartHtml(d) {
  const points = [{ label: "Usual", value: d.was }];
  if (d.prevLow) points.push({ label: "Previous low", value: d.prevLow });
  points.push({ label: "Now", value: d.price });
  const max = Math.max(...points.map((p) => p.value));
  const w = 520;
  const h = 150;
  const base = 118;
  const gap = 46;
  const bw = 74;
  let bars = "";
  points.forEach((p, i) => {
    const bh = Math.max(8, Math.round(((p.value / max) * 92)));
    const x = 20 + i * (bw + gap);
    const y = base - bh;
    const fill = p.label === "Now" ? "#c8102e" : p.label === "Previous low" ? "#0e7a3d" : "#8a8272";
    bars +=
      '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="6" fill="' + fill + '"/>' +
      '<text x="' + (x + bw / 2) + '" y="' + (y - 8) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#1a1a1a">' + money(p.value) + "</text>" +
      '<text x="' + (x + bw / 2) + '" y="' + (base + 20) + '" text-anchor="middle" font-size="13" fill="#5c5648">' + p.label + "</text>";
  });
  return (
    '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Price chart: usual ' + money(d.was) + ", now " + money(d.price) +
    (d.prevLow ? ", previous low " + money(d.prevLow) : "") + '">' + bars + "</svg>"
  );
}

export function detailHtml(d, similar) {
  let sim = "";
  if (similar.length) {
    sim =
      '<div class="similar"><h3>More in ' + d.category + "</h3>" +
      '<div class="grid">' + similar.map(cardHtml).join("") + "</div></div>";
  }
  return (
    '<a class="back" href="#/">&larr; All deals</a>' +
    '<article class="detail">' +
    "<h2>" + d.title + "</h2>" +
    '<p class="detail-store">' + d.store + " · " + d.category + "</p>" +
    '<div class="detail-prices"><span class="price">' + money(d.price) + "</span>" +
    '<span class="was"><s>' + money(d.was) + "</s></span>" +
    '<span class="off">-' + discountOf(d) + "%</span>" +
    signalChip(d) + "</div>" +
    '<p class="evidence"><strong>WHY THIS SIGNAL · </strong>' + d.evidence + "</p>" +
    '<div class="chart-box"><h3>Price picture</h3>' +
    "<p>Usual price against today\u2019s sale price" + (d.prevLow ? " and the previous low the source stated" : "") + ".</p>" +
    priceChartHtml(d) + "</div>" +
    '<a class="visit" href="' + d.url + '" target="_blank" rel="noopener">View at ' + d.store + " &rarr;</a>" +
    '<p class="provenance">' + checkedLabel(d) + ". Price read " + (d.sourceName ? "in " + d.sourceName : "at the source below") +
    '. <a href="' + d.source + '" target="_blank" rel="noopener">Source where the price was read</a>. ' +
    "Prices can change; the store page is the final word.</p>" +
    "</article>" +
    sim
  );
}
