// js/main.js — the starting point. Start reading here.
// Parts in this file:
//   1) Toasts + cart bounce (small feedback animations)
//   2) Buy buttons (Add to Cart, Buy Now, quantity, wishlist, quick view)
//   3) Header search, sidebar menu, wishlist button, newsletter
//   4) Start everything (login, cart, shop, checkout, dark mode)
// Think of it as the switchboard: it just wires things up.

import { initAuth, requireLogin, isGuestMode, session } from "./auth.js";
import { addToCart, changeQty, openCart, saveCart, initCart, setCheckoutHandler } from "./cart.js";
import { render, initShop, toggleWishlist, openQuickView } from "./shop.js";
import { openCheckout, initCheckout } from "./checkout.js";
import { initDark } from "./profile.js";
import { CATEGORIES, getProductsByCategory } from "./data.js";

// Find one thing on the page, like "#cartBtn".
function findElement(selector) {
  return document.querySelector(selector);
}

// ----- TOASTS + CART BOUNCE PART -----
// Show a small pop-up message at the bottom ("Added to cart").
export function showToast(message) {
  const box = findElement("#toastBox");
  if (!box) {
    return;
  }
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  box.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("out");
    setTimeout(() => toast.remove(), 300);
  }, 2200);
}

// Bounce the cart button + pop the number badge when
// something is added to the cart.
function bounceCart() {
  const cartButton = findElement("#cartBtn");
  if (cartButton) {
    cartButton.classList.remove("cart-bounce");
    void cartButton.offsetWidth; // restart the animation
    cartButton.classList.add("cart-bounce");
  }
  const badge = findElement("#cartCount");
  if (badge) {
    badge.classList.remove("badge-pop");
    void badge.offsetWidth;
    badge.classList.add("badge-pop");
  }
}

// ----- BUY BUTTONS PART -----
// These functions are called from buttons inside the product
// cards (see js/shop.js). They live on "window" so the button
// code in the HTML can find them by name.
window.nexamartAdd = (productId) => {
  // You must be logged in before you can buy anything.
  if (!requireLogin()) {
    return;
  }
  // If a colour/size was picked on the product page or in
  // quick view, add that exact variant (with its price).
  const picked = window.__nexamartVariant;
  if (picked && picked.productId === productId) {
    addToCart(productId, 1, picked.label, picked.unitPrice);
  } else {
    addToCart(productId, 1);
  }
  bounceCart();
  showToast("Added to cart ✓");
};

window.nexamartBuy = (productId) => {
  // "Buy Now" adds the product and opens the cart straight away.
  if (!requireLogin()) {
    return;
  }
  const picked = window.__nexamartVariant;
  if (picked && picked.productId === productId) {
    addToCart(productId, 1, picked.label, picked.unitPrice);
  } else {
    addToCart(productId, 1);
  }
  openCart();
};

// "lineIndex" is the position of the line in the cart, so two
// colours of the same product stay separate.
window.nexamartQty = (lineIndex, change) => {
  changeQty(lineIndex, change);
};

// Open the quick-view pop-up for a product.
window.nexamartQuickView = (productId) => {
  openQuickView(productId);
};

window.nexamartWish = (productId, button) => {
  const wished = toggleWishlist(productId);
  if (button) {
    button.classList.toggle("active", wished);
    button.textContent = wished ? "❤️" : "🤍";
  }
  showToast(wished ? "Saved to wishlist ❤️" : "Removed from wishlist");
};

// When the cart's "Checkout" button is pressed, open checkout.
setCheckoutHandler(openCheckout);

// ----- HEADER SEARCH PART -----
// Search from the header. A logged-out searcher becomes a
// guest for that search, so search works without logging in.
function doSearch() {
  const box = findElement("#headerSearch");
  const query = (box.value || "").trim();
  if (!query) {
    return;
  }
  if (!session.user && !isGuestMode()) {
    localStorage.setItem("nexamart_guest", "1");
  }
  location.hash = "#/search?q=" + encodeURIComponent(query);
}
findElement("#headerSearchBtn").onclick = doSearch;
findElement("#headerSearch").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    doSearch();
  }
});

// ----- SIDEBAR PART -----
// Fill the side menu with the 15 categories (photo + name).
findElement("#sidebarCategories").innerHTML = CATEGORIES.map((category) => {
  const first = getProductsByCategory(category.slug)[0];
  const img = first ? first.image : "";
  return `<a href="#/cat/${category.slug}"><img src="${img}" alt="" loading="lazy" />${category.name}</a>`;
}).join("");

function openSidebar() {
  findElement("#sidebar").classList.add("open");
  findElement("#sidebarOverlay").classList.add("open");
}
function closeSidebar() {
  findElement("#sidebar").classList.remove("open");
  findElement("#sidebarOverlay").classList.remove("open");
}
findElement("#menuBtn").onclick = openSidebar;
findElement("#sidebarClose").onclick = closeSidebar;
findElement("#sidebarOverlay").onclick = closeSidebar;
document.querySelectorAll("#sidebar a").forEach((link) => {
  link.addEventListener("click", closeSidebar);
});

// Show the logged-in person's name + photo in the side menu
// (or "Guest" when nobody is logged in).
function updateSidebarProfile() {
  const user = session.user;
  const nameBox = findElement("#sidebarName");
  const emailBox = findElement("#sidebarEmail");
  const adminLink = findElement("#sidebarAdminLink");
  const loginLink = findElement("#sidebarLoginLink");
  const oldAvatar = findElement("#sidebarAvatar");
  if (user) {
    const initial = (user.displayName || user.email || "?").trim().charAt(0).toUpperCase();
    if (user.photoURL && oldAvatar) {
      const safeUrl = String(user.photoURL).replace(/"/g, "&quot;");
      oldAvatar.outerHTML = `<img id="sidebarAvatar" class="sidebar-avatar-img" src="${safeUrl}" alt="" />`;
    } else if (oldAvatar) {
      oldAvatar.outerHTML = `<span id="sidebarAvatar" class="sidebar-avatar">${initial}</span>`;
    }
    nameBox.textContent = user.displayName || user.email;
    emailBox.textContent = user.email;
    adminLink.style.display = session.isAdmin ? "block" : "none";
    loginLink.style.display = "none";
  } else {
    if (oldAvatar) {
      oldAvatar.outerHTML = `<span id="sidebarAvatar" class="sidebar-avatar">?</span>`;
    }
    nameBox.textContent = "Guest";
    emailBox.textContent = "Browse as guest";
    adminLink.style.display = "none";
    loginLink.style.display = "block";
  }
}

// ----- START EVERYTHING PART -----
// Draw the page AND refresh the side menu profile together.
function drawPage() {
  render();
  updateSidebarProfile();
}

// Wishlist button in the header.
findElement("#wishlistBtn").onclick = () => {
  location.hash = "#/wishlist";
};

// Close the quick-view pop-up (X button or the dark background).
findElement("#qvClose").onclick = () => {
  findElement("#quickViewModal").style.display = "none";
};
findElement("#quickViewModal").onclick = (event) => {
  if (event.target.id === "quickViewModal") {
    findElement("#quickViewModal").style.display = "none";
  }
};

// Newsletter signup in the footer: no backend, just a thank-you note.
findElement("#newsletterForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const email = findElement("#newsletterEmail").value.trim();
  if (!email || !email.includes("@")) {
    findElement("#newsletterMsg").textContent = "Please enter a valid email address.";
    return;
  }
  findElement("#newsletterMsg").textContent = "Thanks for subscribing! Offers will come to " + email + ".";
  event.target.reset();
  showToast("Subscribed to the newsletter ✓");
});

// Start each part of the shop, one by one.
initCart();
initShop();
initCheckout();
initDark();

// Start login: it watches who is signed in and updates the
// header (Login button, user name, Admin link). Whenever the
// login changes, redraw the page.
initAuth(drawPage);

// When the page address changes (for example #/cat/saree),
// redraw the page to show the new page.
window.addEventListener("hashchange", drawPage);

// Save the cart and show the first page.
saveCart();
drawPage();

// A small flag other code can check: "yes, the shop started".
window.__nexamartBooted = true;
