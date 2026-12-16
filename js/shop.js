// js/shop.js — the shop pages: home, categories, product, search.
// Parts in this file:
//   1) Small helpers (price, safe text, wishlist)
//   2) Hero banner slider + Flash Sale countdown
//   3) Product cards + category tiles
//   4) Variable products (colours + sizes with different prices)
//   5) Quick view pop-up + Recently Viewed
//   6) Filters + shop sidebar widgets
//   7) Home page (tabs, banners, coupons, Instagram strip)
//   8) Category + All Products pages (with working filters)
//   9) Product page + search page + wishlist page
//   10) About + Contact pages
//   11) The router (which page to show for each #/ address)
// The animation system lives in css/style.css: page fade,
// staggered cards, hero gradient, shine on hover, cart bounce.

// ----- SMALL HELPERS PART -----
import { CATEGORIES, PRODUCTS, getProduct, getProductsByCategory } from "./data.js";
import { session, isGuestMode, renderWelcomePage, renderUserLoginPage, renderAdminLoginPage } from "./auth.js";
import { renderAdmin } from "./admin.js";
import { renderProfile } from "./profile.js";
import { loadMyOrders, trackOrder } from "./checkout.js";

// Find one thing on the page, like "#app".
function findElement(selector) {
  return document.querySelector(selector);
}

// Format a number as a Taka price, for example 8000 -> "8,000৳".
export function formatPrice(amount) {
  return Number(amount).toLocaleString("en-US") + "৳";
}

// Make text safe to put into the page.
function escapeHtml(text) {
  return String(text ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[character]));
}

// The fallback photo if a product photo ever fails to load.
const FALLBACK_IMG = "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80&auto=format&fit=crop";

// ----- WISHLIST PART -----
// The wishlist lives in this browser only.
function loadWishlist() {
  return JSON.parse(localStorage.getItem("nexamart_wishlist") || "[]");
}
function saveWishlist(list) {
  localStorage.setItem("nexamart_wishlist", JSON.stringify(list));
  const badge = findElement("#wishlistCount");
  if (badge) {
    badge.textContent = list.length;
  }
}
export function isWished(productId) {
  return loadWishlist().includes(productId);
}
export function toggleWishlist(productId) {
  const list = loadWishlist();
  const index = list.indexOf(productId);
  if (index >= 0) {
    list.splice(index, 1);
  } else {
    list.push(productId);
  }
  saveWishlist(list);
  return list.includes(productId);
}

// ----- HERO + COUNTDOWN PART -----
// The three hero slides (fashion / lifestyle photos).
const HERO_SLIDES = [
  {
    eyebrow: "✨ New Season Fashion",
    title: "Fashion that fits your life",
    text: "Saree, kurti, three piece and more — fresh styles at honest Taka prices, delivered to your door.",
    img: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1000&q=80&auto=format&fit=crop",
    alt: "Woman shopping with bags",
    cta: "Shop Fashion",
    link: "#/cat/saree",
  },
  {
    eyebrow: "🎧 Gadgets & Audio",
    title: "Sound, smartwatch, power",
    text: "Headphones, earbuds, smartwatches and speakers from brands you trust — with real warranty.",
    img: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1000&q=80&auto=format&fit=crop",
    alt: "Fashion and gadgets flat lay",
    cta: "Shop Gadgets",
    link: "#/cat/headphones",
  },
  {
    eyebrow: "🛍️ Everyday Store",
    title: "Everything, one place",
    text: "Clothes, gadgets, home and more — all in one place, cash on delivery across Bangladesh.",
    img: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=80&auto=format&fit=crop",
    alt: "Clothing store racks",
    cta: "Shop All Products",
    link: "#/all",
  },
];

// Timers running on the current page (cleared on every re-render).
let pageTimers = [];
function clearPageTimers() {
  pageTimers.forEach((timer) => clearInterval(timer));
  pageTimers = [];
}

// Time left until midnight, like "07:42:18".
function countdownLeft() {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const seconds = Math.max(0, Math.floor((midnight - now) / 1000));
  const hours = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  return `${hours}:${minutes}:${secs}`;
}

// Start the hero slider (changes slide every 5 seconds).
function startHeroSlider() {
  let current = 0;
  const slides = document.querySelectorAll(".hero-slide");
  const dots = document.querySelectorAll(".hero-dots button");
  if (!slides.length) {
    return;
  }
  const showSlide = (index) => {
    current = index;
    slides.forEach((slide, i) => slide.classList.toggle("active", i === index));
    dots.forEach((dot, i) => dot.classList.toggle("active", i === index));
  };
  dots.forEach((dot, i) => {
    dot.onclick = () => showSlide(i);
  });
  pageTimers.push(setInterval(() => showSlide((current + 1) % slides.length), 5000));
}

// Start the Flash Sale countdown (ticks every second).
function startCountdown() {
  const badge = findElement("#flashCountdown");
  if (!badge) {
    return;
  }
  const tick = () => {
    badge.textContent = "Ends in " + countdownLeft();
  };
  tick();
  pageTimers.push(setInterval(tick, 1000));
}

// ----- PRODUCT CARDS + TILES PART -----
// One product card. "index" staggers the entrance animation.
// "Hot" = sold 600 or more (pulsing badge). The eye button
// opens the quick view pop-up without leaving the page.
export function productCardHtml(product, index = 0) {
  const off = product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100)
    : 0;
  const wished = isWished(product.id) ? " active" : "";
  const delay = Math.min(index, 12) * 45;
  const hot = product.sold >= 600;
  return `<article class="product-card" style="--d:${delay}ms" onclick="location.hash='#/product/${product.id}'">
    ${hot ? `<span class="hot-badge">🔥 Hot</span>` : ""}
    ${off ? `<span class="flash-badge">−${off}%</span>` : ""}
    <div class="card-img-wrap">
      <img src="${product.image}" alt="${escapeHtml(product.name)}" width="600" height="450" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" />
      <button class="qv-btn" aria-label="Quick view" onclick="event.stopPropagation();window.nexamartQuickView('${product.id}')">👁️</button>
    </div>
    <div class="card-body">
      <p class="card-brand">${escapeHtml(product.brand)}</p>
      <h3>${escapeHtml(product.name)}</h3>
      <div class="card-price-row">
        <span class="card-price">${formatPrice(product.price)}</span>
        ${product.oldPrice > product.price ? `<span class="card-old">${formatPrice(product.oldPrice)}</span><span class="card-off">−${off}%</span>` : ""}
      </div>
      <p class="card-meta"><span>⭐ ${product.rating}</span><span>${product.sold} sold</span></p>
      <div class="card-actions">
        <button class="secondary" onclick="event.stopPropagation();window.nexamartAdd('${product.id}')">🛒 Add</button>
        <button class="primary-btn" onclick="event.stopPropagation();window.nexamartBuy('${product.id}')">Buy Now</button>
        <button class="wish-btn${wished}" aria-label="Wishlist" onclick="event.stopPropagation();window.nexamartWish('${product.id}',this)">${wished ? "❤️" : "🤍"}</button>
      </div>
    </div>
  </article>`;
}

// One category tile with its photo.
function categoryTileHtml(category) {
  const first = getProductsByCategory(category.slug)[0];
  const img = first ? first.image : FALLBACK_IMG;
  return `<a class="cat-tile" href="#/cat/${category.slug}">
    <img src="${img}" alt="${escapeHtml(category.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" />
    <span>${escapeHtml(category.name)}<small>30 products • from ${formatPrice(category.minPrice)}</small></span>
  </a>`;
}

// ----- VARIABLE PRODUCTS PART -----
// Colours and sizes a product comes in (like WooCommerce attributes).
// Clothes get sizes, everything gets colours. Bigger sizes cost a little more.
const CLOTHING = ["tshirt", "shirt", "pant", "hoodie", "jacket", "saree", "threepiece", "kurti"];
const VARIANT_COLORS = ["Black", "White", "Blue", "Red", "Green"];
const VARIANT_SIZES = ["S", "M", "L", "XL"];
const SIZE_EXTRA = { S: 0, M: 0, L: 100, XL: 200 };

function variantOptions(product) {
  return {
    colors: VARIANT_COLORS,
    sizes: CLOTHING.includes(product.category) ? VARIANT_SIZES : null,
  };
}

// Price of a product with the chosen colour/size.
function variantPrice(product, color, size) {
  return product.price + (size ? (SIZE_EXTRA[size] || 0) : 0);
}

// The label saved with the order, like "Blue / L".
function variantLabel(product, color, size) {
  const base = color || product.variant || "Default";
  return size ? `${base} / ${size}` : base;
}

// The colour dot colour for a colour name.
function colorDot(color) {
  const map = { Black: "#1f2937", White: "#f8fafc", Blue: "#2563eb", Red: "#dc2626", Green: "#16a34a" };
  return map[color] || "#9ca3af";
}

// ----- QUICK VIEW + RECENTLY VIEWED PART -----
// A small preview pop-up: photo, price, colours, Add / Buy —
// without leaving the page you are on.
export function openQuickView(productId) {
  const product = getProduct(productId);
  if (!product) {
    return;
  }
  const options = variantOptions(product);
  const off = product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  let selectedColor = product.variant && options.colors.includes(product.variant)
    ? product.variant : options.colors[0];
  const box = findElement("#qvContent");
  const modal = findElement("#quickViewModal");
  if (!box || !modal) {
    location.hash = "#/product/" + productId;
    return;
  }
  box.innerHTML = `<div class="qv-layout">
    <div class="qv-gallery"><img src="${product.image}" alt="${escapeHtml(product.name)}" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" /></div>
    <div class="qv-info">
      <p class="card-brand">${escapeHtml(product.brand)}</p>
      <h3>${escapeHtml(product.name)}</h3>
      <p>⭐ ${product.rating} • ${product.sold} sold • ${product.stock} in stock</p>
      <div class="card-price-row">
        <span class="card-price" id="qvPrice" style="font-size:24px">${formatPrice(product.price)}</span>
        ${product.oldPrice > product.price ? `<span class="card-old">${formatPrice(product.oldPrice)}</span><span class="card-off">−${off}%</span>` : ""}
      </div>
      <div class="variant-row">
        <p class="variant-label">Colour: <b id="qvColorName">${escapeHtml(selectedColor)}</b></p>
        <div class="variant-options">
          ${options.colors.map((color) => `<button class="variant-btn ${color === selectedColor ? "active" : ""}" data-qv-color="${color}"><span class="color-dot" style="background:${colorDot(color)}"></span>${color}</button>`).join("")}
        </div>
      </div>
      <div class="card-actions">
        <button class="secondary" onclick="window.nexamartAdd('${product.id}')">🛒 Add</button>
        <button class="primary-btn" onclick="window.nexamartBuy('${product.id}')">Buy Now</button>
      </div>
      <p style="margin-top:12px"><a class="section-link" href="#/product/${product.id}">View full details →</a></p>
    </div>
  </div>`;
  window.__nexamartVariant = { productId: product.id, label: variantLabel(product, selectedColor, null), unitPrice: product.price };
  box.querySelectorAll("[data-qv-color]").forEach((button) => {
    button.onclick = () => {
      selectedColor = button.dataset.qvColor;
      box.querySelectorAll("[data-qv-color]").forEach((b) => b.classList.toggle("active", b === button));
      findElement("#qvColorName").textContent = selectedColor;
      window.__nexamartVariant = { productId: product.id, label: variantLabel(product, selectedColor, null), unitPrice: product.price };
    };
  });
  modal.style.display = "flex";
}

function closeQuickView() {
  const modal = findElement("#quickViewModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// Remember the last 8 products the visitor opened, so the
// home page can show a "Recently Viewed" strip.
function recordRecent(productId) {
  const list = JSON.parse(localStorage.getItem("nexamart_recent") || "[]")
    .filter((id) => id !== productId);
  list.unshift(productId);
  localStorage.setItem("nexamart_recent", JSON.stringify(list.slice(0, 8)));
}

function loadRecent() {
  return JSON.parse(localStorage.getItem("nexamart_recent") || "[]")
    .map(getProduct).filter(Boolean);
}

// ----- FILTERS PART -----
// The filter choices on category / all-products pages.
// They are kept here so they survive a re-render.
export const filters = { sort: "featured", brand: "", minPrice: "", maxPrice: "" };

// Apply the filters to a product list. Sort, brand and min/max
// price all really work — this is the function that does it.
export function applyFilters(list) {
  let result = [...list];
  if (filters.brand) {
    result = result.filter((product) => product.brand === filters.brand);
  }
  if (filters.minPrice !== "" && !isNaN(Number(filters.minPrice))) {
    result = result.filter((product) => product.price >= Number(filters.minPrice));
  }
  if (filters.maxPrice !== "" && !isNaN(Number(filters.maxPrice))) {
    result = result.filter((product) => product.price <= Number(filters.maxPrice));
  }
  if (filters.sort === "price-asc") {
    result.sort((a, b) => a.price - b.price);
  } else if (filters.sort === "price-desc") {
    result.sort((a, b) => b.price - a.price);
  } else if (filters.sort === "rating") {
    result.sort((a, b) => b.rating - a.rating);
  } else if (filters.sort === "discount") {
    result.sort((a, b) => (1 - b.price / b.oldPrice) - (1 - a.price / a.oldPrice));
  }
  return result;
}

// The filter bar (sort, brand, max price, Filter button).
function filterBarHtml(list, title) {
  const brands = [...new Set(list.map((product) => product.brand))].sort();
  const brandOptions = brands.map((brand) =>
    `<option value="${escapeHtml(brand)}" ${filters.brand === brand ? "selected" : ""}>${escapeHtml(brand)}</option>`).join("");
  return `<div class="filter-bar">
    <label>Sort by
      <select id="filterSort">
        <option value="featured" ${filters.sort === "featured" ? "selected" : ""}>Featured</option>
        <option value="price-asc" ${filters.sort === "price-asc" ? "selected" : ""}>Price: low to high</option>
        <option value="price-desc" ${filters.sort === "price-desc" ? "selected" : ""}>Price: high to low</option>
        <option value="rating" ${filters.sort === "rating" ? "selected" : ""}>Top rated</option>
        <option value="discount" ${filters.sort === "discount" ? "selected" : ""}>Biggest discount</option>
      </select>
    </label>
    <label>Brand
      <select id="filterBrand"><option value="">All brands</option>${brandOptions}</select>
    </label>
    <label>Max price ৳
      <input id="filterMaxPrice" type="number" min="0" placeholder="e.g. 2000" value="${escapeHtml(filters.maxPrice)}" />
    </label>
    <button id="filterApplyBtn" class="primary-btn" style="width:auto">Filter</button>
  </div>
  <p class="meta" id="filterCount"></p>`;
}

// Connect the filter bar: sort + brand apply at once, max
// price applies after you stop typing (or on the Filter button).
function wireFilterBar(list, renderList) {
  const sort = findElement("#filterSort");
  const brand = findElement("#filterBrand");
  const maxPrice = findElement("#filterMaxPrice");
  const applyBtn = findElement("#filterApplyBtn");
  if (!sort) {
    return;
  }
  let maxPriceTimer = null;
  const apply = () => {
    filters.sort = sort.value;
    filters.brand = brand.value;
    filters.maxPrice = maxPrice.value.trim();
    renderList();
  };
  sort.onchange = apply;
  brand.onchange = apply;
  maxPrice.oninput = () => {
    clearTimeout(maxPriceTimer);
    maxPriceTimer = setTimeout(apply, 700);
  };
  maxPrice.onkeydown = (event) => {
    if (event.key === "Enter") {
      apply();
    }
  };
  if (applyBtn) {
    applyBtn.onclick = apply;
  }
}

// ----- SHOP SIDEBAR WIDGETS PART -----
// The left sidebar on shop pages: categories, price filter,
// top products — like the WooCommerce shop page.
function shopSidebarHtml(currentSlug) {
  const top = [...PRODUCTS].sort((a, b) => b.sold - a.sold).slice(0, 5);
  return `<aside class="shop-sidebar">
    <div class="widget">
      <p class="widget-title">Categories</p>
      <nav class="widget-list">
        <a href="#/all" class="${!currentSlug ? "active" : ""}">All Products <span>450</span></a>
        ${CATEGORIES.map((c) => `<a href="#/cat/${c.slug}" class="${currentSlug === c.slug ? "active" : ""}">${escapeHtml(c.name)} <span>30</span></a>`).join("")}
      </nav>
    </div>
    <div class="widget">
      <p class="widget-title">Filter by Price</p>
      <div class="price-row">
        <input id="sbMinPrice" type="number" min="0" placeholder="Min ৳" value="${escapeHtml(filters.minPrice)}" />
        <input id="sbMaxPrice" type="number" min="0" placeholder="Max ৳" value="${escapeHtml(filters.maxPrice)}" />
      </div>
      <p style="margin-top:10px"><button id="sbPriceApply" class="primary-btn">Apply Price</button></p>
    </div>
    <div class="widget">
      <p class="widget-title">🔥 Top Products</p>
      ${top.map((p) => `<div class="top-product" onclick="location.hash='#/product/${p.id}'">
        <img src="${p.image}" alt="" loading="lazy" onerror="this.style.display='none'" />
        <div><b>${escapeHtml(p.name)}</b><span>${formatPrice(p.price)}</span></div>
      </div>`).join("")}
    </div>
  </aside>`;
}

// Connect the sidebar price filter to the same filters
// the filter bar uses, then redraw the product list.
function wireShopSidebar(list, drawList) {
  const min = findElement("#sbMinPrice");
  const max = findElement("#sbMaxPrice");
  const apply = findElement("#sbPriceApply");
  if (!min || !apply) {
    return;
  }
  apply.onclick = () => {
    filters.minPrice = min.value.trim();
    filters.maxPrice = max.value.trim();
    const mainMax = findElement("#filterMaxPrice");
    if (mainMax) {
      mainMax.value = filters.maxPrice;
    }
    drawList();
  };
}

// ----- HOME PAGE PART -----
// The shop's front page: hero, Flash Sale, categories, picks.
function renderHome() {
  const app = findElement("#app");
  const flash = PRODUCTS.filter((p) => p.oldPrice > p.price).slice(0, 8);
  const fashion = getProductsByCategory("saree").slice(0, 4)
    .concat(getProductsByCategory("kurti").slice(0, 4));
  const justForYou = PRODUCTS.slice(0, 28);
  const recent = loadRecent();
  const instaShots = ["saree", "kurti", "headphones", "smartwatch", "handbag", "jewellery"]
    .map((slug) => getProductsByCategory(slug)[0]).filter(Boolean);
  app.innerHTML = `<div class="animate-page">
    <section class="hero">
      <span class="offer-ribbon">🎉 Festival Offer — Up to 40% Off</span>
      <span class="float-shape blob-1"></span>
      <span class="float-shape blob-2"></span>
      <span class="float-shape blob-3"></span>
      <span class="float-shape star-1">✦</span>
      <span class="float-shape star-2">✦</span>
      <span class="float-shape star-3">✦</span>
      ${HERO_SLIDES.map((slide, i) => `
        <div class="hero-slide ${i === 0 ? "active" : ""}">
          <div class="hero-copy">
            <span class="hero-eyebrow">${slide.eyebrow}</span>
            <h1>${slide.title}</h1>
            <p>${slide.text}</p>
            <div class="hero-cta">
              <a class="primary-btn" style="width:auto" href="${slide.link}">${slide.cta} →</a>
              <a class="secondary" href="#/flash">⚡ Flash Sale</a>
            </div>
          </div>
          <div class="hero-photo"><img src="${slide.img}" alt="${slide.alt}" width="1000" height="700" ${i === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" onerror="this.style.display='none'" /></div>
        </div>`).join("")}
      <div class="hero-dots">${HERO_SLIDES.map((_, i) => `<button aria-label="Slide ${i + 1}" class="${i === 0 ? "active" : ""}"></button>`).join("")}</div>
    </section>

    <div class="coupon-strip">
      <span>🎉 <b>20% off</b> your first order</span>
      <span class="coupon-code">BLACK20</span>
      <span>• Cash on Delivery • Dhaka ৳80 • Outside Dhaka ৳120</span>
    </div>

    <div class="section-head">
      <h2 class="section-title">⚡ <span class="grad-text">Flash Sale</span></h2>
      <a class="section-link" href="#/flash">View all →</a>
    </div>
    <p class="section-sub"><span class="countdown-badge" id="flashCountdown">Ends in --:--:--</span></p>
    <div class="product-grid">${flash.map((p, i) => productCardHtml(p, i)).join("")}</div>

    <h2 class="section-title">🛍️ <span class="grad-text">Shop by Category</span></h2>
    <p class="section-sub">Fifteen categories — pick one and start browsing.</p>
    <div class="tile-grid">${CATEGORIES.map(categoryTileHtml).join("")}</div>

    <h2 class="section-title">🔥 <span class="grad-text">Trending Products</span></h2>
    <p class="section-sub">Featured, best sellers and new arrivals — switch the tab.</p>
    <div class="product-tabs">
      <button class="tab-btn active" data-tab="featured">Featured</button>
      <button class="tab-btn" data-tab="best">Best Sellers</button>
      <button class="tab-btn" data-tab="new">New Arrivals</button>
    </div>
    <div id="tabGrid" class="product-grid tab-panel">${PRODUCTS.slice(0, 8).map((p, i) => productCardHtml(p, i)).join("")}</div>

    <div class="promo-banners">
      <div class="promo-banner">
        <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1000&q=80&auto=format&fit=crop" alt="Fashion sale" loading="lazy" onerror="this.style.display='none'" />
        <div><h3>Fashion Fest — Up to 40% Off</h3><p>Saree, kurti, three piece and more.</p><a class="primary-btn" href="#/cat/saree">Shop Fashion →</a></div>
      </div>
      <div class="promo-banner teal-2">
        <img src="https://images.unsplash.com/photo-1498049794561-7780e7231661?w=1000&q=80&auto=format&fit=crop" alt="Gadgets sale" loading="lazy" onerror="this.style.display='none'" />
        <div><h3>Gadget Deals — From ৳899</h3><p>Headphones, smartwatch, power bank.</p><a class="primary-btn" href="#/cat/headphones">Shop Gadgets →</a></div>
      </div>
    </div>

    <h2 class="section-title">🏷️ <span class="grad-text">Coupons &amp; Offers</span></h2>
    <p class="section-sub">Use these at checkout — no extra steps needed.</p>
    <div class="coupons-section">
      <div class="coupon-card"><b>20% off your first order</b><span class="coupon-code-big">BLACK20</span><span class="meta">Minimum order ৳1,000. One use per customer.</span></div>
      <div class="coupon-card amber"><b>Free delivery over ৳2,000</b><span class="coupon-code-big">FREESHIP</span><span class="meta">Applies automatically at checkout on orders over ৳2,000.</span></div>
    </div>

    <h2 class="section-title">👗 <span class="grad-text">Fashion Picks</span></h2>
    <p class="section-sub">Saree and kurti styles customers love.</p>
    <div class="product-grid">${fashion.map((p, i) => productCardHtml(p, i)).join("")}</div>

    ${recent.length ? `<h2 class="section-title">🕘 <span class="grad-text">Recently Viewed</span></h2>
    <p class="section-sub">Products you looked at — pick up where you left off.</p>
    <div class="recent-row">${recent.map((p) => `<div class="recent-card" onclick="location.hash='#/product/${p.id}'">
      <img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.style.display='none'" />
      <div><h4>${escapeHtml(p.name)}</h4><p>${formatPrice(p.price)}</p></div>
    </div>`).join("")}</div>` : ""}

    <h2 class="section-title">✨ <span class="grad-text">Just For You</span></h2>
    <p class="section-sub">A mix of everything in the store.</p>
    <div class="product-grid">${justForYou.map((p, i) => productCardHtml(p, i)).join("")}</div>
    <p style="text-align:center;margin-top:18px"><a class="primary-btn" style="width:auto;display:inline-block" href="#/all">View All Products →</a></p>

    <div class="insta-strip">
      <h2 class="section-title">📷 <span class="grad-text">Follow Us on Instagram</span></h2>
      <p class="section-sub">@nexamart — new styles, offers and behind the scenes.</p>
      <div class="insta-grid">${instaShots.map((p) => `<a href="#/product/${p.id}" aria-label="${escapeHtml(p.name)}"><img src="${p.image}" alt="${escapeHtml(p.name)}" loading="lazy" onerror="this.style.display='none'" /></a>`).join("")}</div>
    </div>
  </div>`;
  startHeroSlider();
  startCountdown();
  // The product tabs: Featured / Best Sellers / New Arrivals.
  const tabLists = {
    featured: () => PRODUCTS.slice(0, 8),
    best: () => [...PRODUCTS].sort((a, b) => b.sold - a.sold).slice(0, 8),
    new: () => PRODUCTS.slice(-8).reverse(),
  };
  document.querySelectorAll(".tab-btn").forEach((button) => {
    button.onclick = () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === button));
      const grid = findElement("#tabGrid");
      if (grid) {
        grid.innerHTML = tabLists[button.dataset.tab]().map((p, i) => productCardHtml(p, i)).join("");
        grid.classList.remove("tab-panel");
        void grid.offsetWidth; // restart the fade animation
        grid.classList.add("tab-panel");
      }
    };
  });
}

// ----- CATEGORY + ALL PRODUCTS PAGES PART -----
// One category page: all 30 products at once, with filters.
function renderCategory(slug) {
  const category = CATEGORIES.find((c) => c.slug === slug);
  const app = findElement("#app");
  if (!category) {
    app.innerHTML = `<div class="animate-page"><h2>Category not found</h2><p><a href="#/">← Back home</a></p></div>`;
    return;
  }
  const all = getProductsByCategory(slug);
  const drawList = () => {
    const list = applyFilters(all);
    const grid = findElement("#catGrid");
    const count = findElement("#filterCount");
    if (grid) {
      grid.innerHTML = list.length
        ? list.map((p, i) => productCardHtml(p, i)).join("")
        : `<div class="empty"><p>No products match these filters.</p><p><button class="primary-btn" style="width:auto" onclick="location.hash='#/all'">Show all products</button></p></div>`;
    }
    if (count) {
      count.textContent = `${list.length} of ${all.length} products`;
    }
  };
  app.innerHTML = `<div class="animate-page">
    <h2 class="section-title"><span class="grad-text">${escapeHtml(category.name)}</span></h2>
    <p class="section-sub">${all.length} products • from ${formatPrice(category.minPrice)}</p>
    <div class="shop-layout">
      ${shopSidebarHtml(slug)}
      <div class="shop-main">
        ${filterBarHtml(all, category.name)}
        <div id="skeletonBox" class="product-grid">${Array.from({ length: 6 }).map(() => `<div class="skeleton"></div>`).join("")}</div>
        <div id="catGrid" class="product-grid" style="display:none"></div>
      </div>
    </div>
  </div>`;
  wireFilterBar(all, drawList);
  wireShopSidebar(all, drawList);
  // Skeletons shimmer briefly, then the real cards appear.
  setTimeout(() => {
    const box = findElement("#skeletonBox");
    const grid = findElement("#catGrid");
    if (box && grid) {
      box.style.display = "none";
      grid.style.display = "grid";
      drawList();
    }
  }, 300);
}

// All products, with the same filters. Shows 60 at a time.
let allShown = 60;
function renderAll() {
  const app = findElement("#app");
  const drawList = () => {
    const list = applyFilters(PRODUCTS);
    const grid = findElement("#catGrid");
    const count = findElement("#filterCount");
    const more = findElement("#loadMoreBtn");
    if (grid) {
      grid.innerHTML = list.slice(0, allShown).map((p, i) => productCardHtml(p, i)).join("") ||
        `<div class="empty"><p>No products match these filters.</p></div>`;
    }
    if (count) {
      count.textContent = `Showing ${Math.min(allShown, list.length)} of ${list.length} products`;
    }
    if (more) {
      more.style.display = list.length > allShown ? "inline-block" : "none";
    }
  };
  app.innerHTML = `<div class="animate-page">
    <h2 class="section-title"><span class="grad-text">All Products</span></h2>
    <p class="section-sub">Everything in the store, in one place.</p>
    <div class="shop-layout">
      ${shopSidebarHtml(null)}
      <div class="shop-main">
        ${filterBarHtml(PRODUCTS, "All Products")}
        <div id="catGrid" class="product-grid"></div>
        <p style="text-align:center;margin-top:18px"><button id="loadMoreBtn" class="secondary">Load more products</button></p>
      </div>
    </div>
  </div>`;
  wireFilterBar(PRODUCTS, () => { allShown = 60; drawList(); });
  wireShopSidebar(PRODUCTS, drawList);
  findElement("#loadMoreBtn").onclick = () => {
    allShown += 60;
    drawList();
  };
  drawList();
}

// ----- PRODUCT PAGE PART -----
// One product: big photo, price, buy buttons, related picks.
function renderProduct(productId) {
  const product = getProduct(productId);
  const app = findElement("#app");
  if (!product) {
    app.innerHTML = `<div class="animate-page"><h2>Product not found</h2><p><a href="#/">← Back home</a></p></div>`;
    return;
  }
  const siblings = getProductsByCategory(product.category).filter((p) => p.id !== product.id).slice(0, 4);
  const others = siblings.map((p) => p.image);
  const off = product.oldPrice > product.price
    ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
  const wished = isWished(product.id) ? " active" : "";
  app.innerHTML = `<div class="animate-page">
    <p><a href="#/cat/${product.category}">← ${escapeHtml(product.categoryName)}</a></p>
    <div class="product-detail">
      <div class="product-gallery">
        <img id="mainProductImg" src="${product.image}" alt="${escapeHtml(product.name)}" width="600" height="450" onerror="this.onerror=null;this.src='${FALLBACK_IMG}'" />
        <div class="thumb-row">
          ${[product.image, ...others].map((img, i) => `<img class="thumb ${i === 0 ? "active" : ""}" src="${img}" alt="Photo ${i + 1}" width="120" height="90" loading="lazy" onerror="this.style.display='none'" />`).join("")}
        </div>
      </div>
      <div class="product-info">
        <p class="card-brand">${escapeHtml(product.brand)}</p>
        <h2>${escapeHtml(product.name)}</h2>
        <p>⭐ ${product.rating} • ${product.sold} sold • ${product.stock} in stock</p>
        <div class="card-price-row">
          <span class="card-price" id="variantPrice" style="font-size:28px">${formatPrice(product.price)}</span>
          ${product.oldPrice > product.price ? `<span class="card-old">${formatPrice(product.oldPrice)}</span><span class="card-off">−${off}%</span>` : ""}
        </div>
        <p class="meta">${escapeHtml(product.description)}</p>
        <div class="variant-row">
          <p class="variant-label">Colour: <b id="variantColorName">${escapeHtml(product.variant)}</b></p>
          <div class="variant-options" id="colorOptions"></div>
        </div>
        <div class="variant-row" id="sizeRow" style="display:none">
          <p class="variant-label">Size: <b id="variantSizeName">M</b></p>
          <div class="variant-options" id="sizeOptions"></div>
        </div>
        <div class="card-actions" style="max-width:420px">
          <button class="secondary" onclick="window.nexamartAdd('${product.id}')">Add to Cart</button>
          <button class="primary-btn" onclick="window.nexamartBuy('${product.id}')">Buy Now</button>
          <button class="wish-btn${wished}" aria-label="Wishlist" onclick="window.nexamartWish('${product.id}',this)">${wished ? "❤️" : "🤍"}</button>
        </div>
        <p class="meta" style="margin-top:12px">🚚 Dhaka delivery ৳80 (1–2 days) • Outside Dhaka ৳120 (2–4 days) • 💵 Cash on Delivery • 🏷️ BLACK20 = 20% off • Prices include 5% VAT</p>
      </div>
    </div>
    <h2 class="section-title">You may also like</h2>
    <div class="product-grid">${siblings.map((p, i) => productCardHtml(p, i)).join("")}</div>
  </div>`;
  // Remember this product for the "Recently Viewed" strip on the home page.
  recordRecent(product.id);
  // Colour + size pickers (variable product). Bigger sizes cost a little more.
  const options = variantOptions(product);
  let selectedColor = product.variant && options.colors.includes(product.variant)
    ? product.variant : options.colors[0];
  let selectedSize = options.sizes ? "M" : null;
  const colorBox = findElement("#colorOptions");
  if (colorBox) {
    colorBox.innerHTML = options.colors.map((color) =>
      `<button class="variant-btn ${color === selectedColor ? "active" : ""}" data-color="${color}"><span class="color-dot" style="background:${colorDot(color)}"></span>${color}</button>`).join("");
  }
  const sizeRow = findElement("#sizeRow");
  const sizeBox = findElement("#sizeOptions");
  if (options.sizes && sizeRow && sizeBox) {
    sizeRow.style.display = "block";
    sizeBox.innerHTML = options.sizes.map((size) =>
      `<button class="variant-btn ${size === selectedSize ? "active" : ""}" data-size="${size}">${size}${SIZE_EXTRA[size] ? ` (+${formatPrice(SIZE_EXTRA[size])})` : ""}</button>`).join("");
  }
  const updateVariant = () => {
    window.__nexamartVariant = {
      productId: product.id,
      label: variantLabel(product, selectedColor, selectedSize),
      unitPrice: variantPrice(product, selectedColor, selectedSize),
    };
    const priceBox = findElement("#variantPrice");
    if (priceBox) {
      priceBox.textContent = formatPrice(window.__nexamartVariant.unitPrice);
    }
    const colorName = findElement("#variantColorName");
    if (colorName) {
      colorName.textContent = selectedColor;
    }
    const sizeName = findElement("#variantSizeName");
    if (sizeName) {
      sizeName.textContent = selectedSize || "—";
    }
  };
  app.querySelectorAll("[data-color]").forEach((button) => {
    button.onclick = () => {
      selectedColor = button.dataset.color;
      app.querySelectorAll("[data-color]").forEach((b) => b.classList.toggle("active", b === button));
      updateVariant();
    };
  });
  app.querySelectorAll("[data-size]").forEach((button) => {
    button.onclick = () => {
      selectedSize = button.dataset.size;
      app.querySelectorAll("[data-size]").forEach((b) => b.classList.toggle("active", b === button));
      updateVariant();
    };
  });
  updateVariant();
  app.querySelectorAll(".thumb").forEach((thumb) => {
    thumb.onclick = () => {
      findElement("#mainProductImg").src = thumb.src;
      app.querySelectorAll(".thumb").forEach((t) => t.classList.remove("active"));
      thumb.classList.add("active");
    };
  });
}

// ----- SEARCH + WISHLIST PAGES PART -----
function renderSearch(query) {
  const app = findElement("#app");
  const q = query.toLowerCase();
  const results = PRODUCTS.filter((p) =>
    p.name.toLowerCase().includes(q) ||
    p.brand.toLowerCase().includes(q) ||
    p.categoryName.toLowerCase().includes(q));
  app.innerHTML = `<div class="animate-page">
    <h2 class="section-title">Search: <span class="grad-text">${escapeHtml(query)}</span></h2>
    <p class="section-sub">${results.length} product(s) found</p>
    ${results.length
      ? `<div class="product-grid">${results.slice(0, 60).map((p, i) => productCardHtml(p, i)).join("")}</div>`
      : `<div class="empty"><p>No products found for "${escapeHtml(query)}".</p><p><a class="primary-btn" style="width:auto;display:inline-block" href="#/all">Show all products</a></p></div>`}
  </div>`;
}

function renderWishlist() {
  const app = findElement("#app");
  const items = loadWishlist().map(getProduct).filter(Boolean);
  app.innerHTML = `<div class="animate-page">
    <h2 class="section-title">❤️ <span class="grad-text">My Wishlist</span></h2>
    <p class="section-sub">${items.length} saved product(s)</p>
    ${items.length
      ? `<div class="product-grid">${items.map((p, i) => productCardHtml(p, i)).join("")}</div>`
      : `<div class="empty"><p>Your wishlist is empty — tap 🤍 on any product to save it here.</p></div>`}
  </div>`;
}

// ----- ORDERS + TRACK PAGES PART -----
// My Orders list + track one order by its SN- number.
function renderOrdersPage() {
  const app = findElement("#app");
  if (!session.user) {
    app.innerHTML = `<div class="animate-page"><h2>My Orders</h2><p>Please login first to see your orders.</p><p><a class="primary-btn" style="width:auto;display:inline-block" href="#/login">Login</a></p></div>`;
    return;
  }
  app.innerHTML = `<div class="animate-page">
    <h2 class="section-title">📦 <span class="grad-text">My Orders</span></h2>
    <div id="myOrders"><p>Loading orders...</p></div>
    <h2 class="section-title">🔎 <span class="grad-text">Track Order</span></h2>
    <p class="section-sub">Enter your SN- number to see where your order is.</p>
    <input id="trackInput" placeholder="SN- number" style="max-width:320px" />
    <p><button class="primary-btn" style="width:auto" id="trackBtn">Track Order</button></p>
    <div id="trackResult"></div>
  </div>`;
  loadMyOrders();
  findElement("#trackBtn").onclick = trackOrder;
}

// ----- ABOUT + CONTACT PAGES PART -----
// Simple pages reachable from the header and the footer.
function renderAbout() {
  const app = findElement("#app");
  app.innerHTML = `<div class="animate-page about-page">
    <div class="about-hero">
      <h2>About RS Smart Mart</h2>
      <p>RS Smart Mart is a Bangladeshi online store — 450 products across 15 categories, honest Taka prices, and cash on delivery to every district. We started with one simple idea: good shopping should be easy for everyone, on any phone.</p>
    </div>
    <div class="about-grid">
      <div class="about-card"><b>🛍️ 450+ products</b><p>Fashion, gadgets, home and more — 15 categories, 30 products in each.</p></div>
      <div class="about-card"><b>🚚 Fast delivery</b><p>Dhaka ৳80 (1–2 days), outside Dhaka ৳120 (2–4 days). Free delivery on orders over ৳2,000.</p></div>
      <div class="about-card"><b>💵 Cash on Delivery</b><p>Pay when your order arrives. bKash, Nagad and bank transfer also work.</p></div>
      <div class="about-card"><b>🏷️ BLACK20</b><p>20% off your first order with code BLACK20 (minimum order ৳1,000).</p></div>
    </div>
    <p style="margin-top:20px"><a class="primary-btn" style="width:auto;display:inline-block" href="#/all">Start Shopping →</a></p>
  </div>`;
}

function renderContact() {
  const app = findElement("#app");
  app.innerHTML = `<div class="animate-page contact-page">
    <h2 class="section-title">✉️ <span class="grad-text">Contact Us</span></h2>
    <p class="section-sub">Questions about an order, a product, or delivery? Write to us — we reply within one working day.</p>
    <div class="contact-grid">
      <div class="contact-info">
        <p><b>📍 Address</b><br />Mirpur, Dhaka 1216, Bangladesh</p>
        <p style="margin-top:12px"><b>📞 Phone</b><br />01700-000000</p>
        <p style="margin-top:12px"><b>✉️ Email</b><br />support@nexamart.com</p>
        <p style="margin-top:12px"><b>🕙 Hours</b><br />Open every day, 9 AM – 10 PM</p>
      </div>
      <form class="contact-form" id="contactForm">
        <label>Your name<input name="name" required placeholder="Your name" /></label>
        <label>Email<input name="email" type="email" required placeholder="you@example.com" /></label>
        <label>Message<textarea name="message" rows="4" required placeholder="How can we help?"></textarea></label>
        <button class="full-btn" type="submit">Send Message</button>
        <p id="contactMsg" class="meta"></p>
      </form>
    </div>
  </div>`;
  findElement("#contactForm").onsubmit = (event) => {
    event.preventDefault();
    findElement("#contactMsg").textContent = "Thanks! Your message has been received — we will reply soon.";
    event.target.reset();
  };
}

// ----- ROUTER PART -----
// Read the address (#/...) and draw the right page.
export function render() {
  clearPageTimers();
  window.__nexamartVariant = null; // forget the product-page colour/size
  const hash = location.hash || "#/";
  const app = findElement("#app");
  // The header search box keeps what you typed.
  const searchBox = findElement("#headerSearch");
  // Login-first: nobody logged in and not a guest yet? Show
  // the welcome page with User Login / Admin Login / Guest.
  if (!session.user && !isGuestMode()) {
    if (hash === "#/login") {
      renderUserLoginPage(render);
      return;
    }
    if (hash === "#/admin-login") {
      renderAdminLoginPage(render);
      return;
    }
    // About + Contact are public pages, like the demo store.
    if (hash === "#/about") {
      renderAbout();
      return;
    }
    if (hash === "#/contact") {
      renderContact();
      return;
    }
    // A logged-out search still works (guest search).
    if (hash.startsWith("#/search?")) {
      const query = new URLSearchParams(hash.split("?")[1]).get("q") || "";
      renderSearch(query);
      return;
    }
    renderWelcomePage(render);
    return;
  }
  if (hash === "#/" || hash === "") {
    renderHome();
  } else if (hash === "#/login") {
    renderUserLoginPage(render);
  } else if (hash === "#/admin-login") {
    renderAdminLoginPage(render);
  } else if (hash === "#/all") {
    renderAll();
  } else if (hash === "#/flash") {
    const flash = PRODUCTS.filter((p) => p.oldPrice > p.price);
    app.innerHTML = `<div class="animate-page">
      <h2 class="section-title">⚡ <span class="grad-text">Flash Sale</span></h2>
      <p class="section-sub"><span class="countdown-badge" id="flashCountdown">Ends in --:--:--</span></p>
      <div class="product-grid">${flash.slice(0, 40).map((p, i) => productCardHtml(p, i)).join("")}</div>
    </div>`;
    startCountdown();
  } else if (hash.startsWith("#/cat/")) {
    renderCategory(hash.replace("#/cat/", ""));
  } else if (hash.startsWith("#/product/")) {
    renderProduct(hash.replace("#/product/", ""));
  } else if (hash.startsWith("#/search?")) {
    const query = new URLSearchParams(hash.split("?")[1]).get("q") || "";
    if (searchBox) {
      searchBox.value = query;
    }
    renderSearch(query);
  } else if (hash === "#/wishlist") {
    renderWishlist();
  } else if (hash === "#/about") {
    renderAbout();
  } else if (hash === "#/contact") {
    renderContact();
  } else if (hash === "#/orders" || hash === "#/track") {
    renderOrdersPage();
  } else if (hash === "#/profile") {
    renderProfile();
  } else if (hash === "#/admin") {
    renderAdmin();
  } else {
    renderHome();
  }
  // Highlight the current page in the top menu.
  document.querySelectorAll(".header-nav a").forEach((link) => {
    const nav = link.dataset.nav;
    link.classList.toggle("active",
      (nav === "home" && (hash === "#/" || hash === "")) ||
      (nav === "all" && hash === "#/all") ||
      (nav === "flash" && hash === "#/flash") ||
      (nav === "orders" && (hash === "#/orders" || hash === "#/track")) ||
      (nav === "profile" && hash === "#/profile") ||
      (nav === "about" && hash === "#/about") ||
      (nav === "contact" && hash === "#/contact") ||
      (nav === "admin" && hash === "#/admin"));
  });
  window.scrollTo(0, 0);
}

// ----- START SHOP PART -----
// Fill the wishlist number in the header.
export function initShop() {
  saveWishlist(loadWishlist());
}
