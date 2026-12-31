/**
 * NovaTech - Main JavaScript (Shared Across All Pages)
 * Pure ES6 Vanilla JS handling:
 *  1. Mobile hamburger menu toggle
 *  2. Active navigation link highlighting
 *  3. Cart badge counter synced via window.Store (with localStorage fallback)
 *  4. Shared product-card actions, Quick View, and cart feedback
 *  5. Homepage deal switcher and featured products
 *  6. Contact form client-side validation on contact.html
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  initMobileNav();
  highlightActiveNavLink();
  syncCartBadge();
  initProductInteractions();
  initHeroDealSwitcher();
  renderHomepageFeaturedProducts();
  initContactFormValidation();
});

/**
 * 1. Mobile Hamburger Menu Toggle
 * Toggles the responsive navigation drawer and updates ARIA state.
 */
function initMobileNav() {
  const hamburgerBtn = document.getElementById("hamburger-btn");
  const navMenu = document.getElementById("nav-menu");

  if (!hamburgerBtn || !navMenu) return;

  hamburgerBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("is-open");
    hamburgerBtn.classList.toggle("is-open", isOpen);
    hamburgerBtn.setAttribute("aria-expanded", String(isOpen));
  });

  // Close the mobile menu when a nav link is clicked
  const menuLinks = navMenu.querySelectorAll("a");
  menuLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navMenu.classList.contains("is-open")) {
        navMenu.classList.remove("is-open");
        hamburgerBtn.classList.remove("is-open");
        hamburgerBtn.setAttribute("aria-expanded", "false");
      }
    });
  });

  // Close the mobile menu if the user presses Escape
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && navMenu.classList.contains("is-open")) {
      navMenu.classList.remove("is-open");
      hamburgerBtn.classList.remove("is-open");
      hamburgerBtn.setAttribute("aria-expanded", "false");
      hamburgerBtn.focus();
    }
  });
}

/**
 * 2. Active Navigation Link Highlighter
 * Matches the current page filename against each navbar link's href.
 */
function highlightActiveNavLink() {
  const currentPath = window.location.pathname;
  const currentPage = currentPath.split("/").pop() || "index.html";
  const navLinks = document.querySelectorAll(".nav-menu a[href]");

  navLinks.forEach((link) => {
    const linkPage = link.getAttribute("href");
    const isAdminRoute = currentPage === "admin.html" && linkPage === "login.html";
    const isProductRoute =
      currentPage === "product-detail.html" && linkPage === "products.html";

    if (linkPage === currentPage || isAdminRoute || isProductRoute) {
      link.classList.add("active");
      link.setAttribute("aria-current", "page");
    } else {
      link.classList.remove("active");
      link.removeAttribute("aria-current");
    }
  });
}

/**
 * 3. Cart Badge Counter Sync
 * Delegates to Store.updateCartBadge() when js/store.js is loaded.
 */
function syncCartBadge() {
  if (window.Store && typeof window.Store.updateCartBadge === "function") {
    window.Store.updateCartBadge();
    return;
  }

  const cartCountEl = document.getElementById("cart-count");
  if (!cartCountEl) return;

  let totalItems = 0;
  try {
    const rawCart = localStorage.getItem("novatech_cart");
    const parsedCart = rawCart ? JSON.parse(rawCart) : [];
    if (Array.isArray(parsedCart)) {
      totalItems = parsedCart.reduce((sum, item) => {
        const qty = Number(item && item.quantity);
        return sum + (Number.isFinite(qty) && qty > 0 ? qty : 1);
      }, 0);
    }
  } catch (error) {
    totalItems = 0;
  }

  cartCountEl.textContent = String(totalItems);
}

/**
 * Adds product-card actions, accessible Quick View, and shared cart feedback.
 */
function initProductInteractions() {
  if (
    !window.Store ||
    !document.querySelector(
      "#featured-products-grid, #products-grid, #related-products-grid"
    )
  ) {
    return;
  }

  const Store = window.Store;
  const modal = document.createElement("div");
  modal.id = "quick-view-modal";
  modal.className = "modal-backdrop is-hidden";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-labelledby", "quick-view-title");
  modal.innerHTML = `
    <article class="quick-view-modal card">
      <button type="button" class="modal-close-btn quick-view-close"
        aria-label="Close quick view">&times;</button>
      <div class="quick-view-image-wrap">
        <img class="quick-view-image" src="" alt="" />
      </div>
      <div class="quick-view-content">
        <span class="detail-category-badge quick-view-category"></span>
        <span class="product-stock quick-view-stock"></span>
        <h2 id="quick-view-title" class="detail-title"></h2>
        <p class="quick-view-description"></p>
        <p class="detail-price quick-view-price"></p>
        <button type="button" class="btn btn-primary btn-block add-to-cart-btn quick-view-add"
          data-product-id="">Add to Cart</button>
      </div>
    </article>
  `;
  document.body.appendChild(modal);

  const image = modal.querySelector(".quick-view-image");
  const category = modal.querySelector(".quick-view-category");
  const title = modal.querySelector("#quick-view-title");
  const description = modal.querySelector(".quick-view-description");
  const price = modal.querySelector(".quick-view-price");
  const stock = modal.querySelector(".quick-view-stock");
  const addButton = modal.querySelector(".quick-view-add");
  const closeButton = modal.querySelector(".quick-view-close");
  let lastTrigger = null;
  const feedbackTimers = new WeakMap();

  function closeModal() {
    modal.classList.add("is-hidden");
    document.body.style.overflow = "";
    if (lastTrigger) lastTrigger.focus();
  }

  function openModal(productId, trigger) {
    const product = Store.getProductById(productId);
    if (!product || product.active !== true) return;

    image.src = product.image;
    image.alt = product.name;
    category.textContent = product.category;
    title.textContent = product.name;
    description.textContent = product.fullDescription || product.description;
    price.textContent = Store.formatNaira(product.price);
    addButton.dataset.productId = product.id;
    stock.textContent =
      Number.isFinite(Number(product.stock)) &&
      product.stock !== null &&
      product.stock !== "" &&
      Number(product.stock) <= 5
        ? "Limited Stock"
        : "In Stock";
    stock.classList.toggle("is-limited", stock.textContent === "Limited Stock");

    lastTrigger = trigger;
    modal.classList.remove("is-hidden");
    document.body.style.overflow = "hidden";
    closeButton.focus();
  }

  document.addEventListener("click", (event) => {
    const quickViewButton = event.target.closest(".quick-view-btn");
    if (quickViewButton) {
      openModal(quickViewButton.dataset.productId, quickViewButton);
      return;
    }

    if (event.target === modal) {
      closeModal();
      return;
    }

    const button = event.target.closest(".add-to-cart-btn");
    if (!button) return;

    const productId = button.dataset.productId;
    const quantityInput =
      button.id === "detail-add-to-cart"
        ? document.getElementById("detail-qty")
        : null;
    const requestedQuantity = quantityInput
      ? Math.max(1, parseInt(quantityInput.value, 10) || 1)
      : 1;
    if (quantityInput) quantityInput.value = String(requestedQuantity);
    const addedProduct = Store.addToCart(productId, requestedQuantity);
    if (!addedProduct) return;

    button.dataset.originalLabel =
      button.dataset.originalLabel || button.textContent.trim();
    button.textContent = "Added ✓";
    button.classList.add("is-added");
    Store.showToast(`${addedProduct.name} added to cart.`);

    const cartBadge = document.getElementById("cart-count");
    if (cartBadge) {
      cartBadge.classList.remove("is-pulsing");
      void cartBadge.offsetWidth;
      cartBadge.classList.add("is-pulsing");
      window.setTimeout(() => cartBadge.classList.remove("is-pulsing"), 650);
    }

    window.clearTimeout(feedbackTimers.get(button));
    const timer = window.setTimeout(() => {
      button.textContent = button.dataset.originalLabel;
      button.classList.remove("is-added");
    }, 1200);
    feedbackTimers.set(button, timer);
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    if (event.shiftKey && document.activeElement === closeButton) {
      event.preventDefault();
      addButton.focus();
    } else if (!event.shiftKey && document.activeElement === addButton) {
      event.preventDefault();
      closeButton.focus();
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.classList.contains("is-hidden")) {
      closeModal();
    }
  });
}

/**
 * Lets visitors switch among the first three active catalog products in the hero.
 */
function initHeroDealSwitcher() {
  const image = document.getElementById("hero-product-image");
  const name = document.getElementById("hero-product-name");
  const price = document.getElementById("hero-product-price");
  const controls = document.querySelectorAll("[data-hero-slide]");
  if (!image || !name || !price || !window.Store || controls.length === 0) return;

  const Store = window.Store;
  const deals = Store.getActiveProducts().slice(0, controls.length);
  let dealTransitionTimer = null;

  controls.forEach((button, index) => {
    button.hidden = !deals[index];
    button.addEventListener("click", () => {
      const deal = deals[index];
      if (!deal) return;

      image.classList.add("is-changing");
      window.clearTimeout(dealTransitionTimer);
      dealTransitionTimer = window.setTimeout(() => {
        image.src = deal.image;
        image.alt = deal.name;
        name.textContent = deal.name;
        price.textContent = Store.formatNaira(deal.price);
        image.classList.remove("is-changing");
      }, 120);

      controls.forEach((control, controlIndex) => {
        const isActive = controlIndex === index;
        control.classList.toggle("is-active", isActive);
        control.setAttribute("aria-pressed", String(isActive));
      });
    });
  });

  if (deals.length > 0) controls[0].click();
}

/**
 * 4. Homepage Featured Products Preview
 * Renders the first 4 active products from Store.getActiveProducts() on index.html.
 */
function renderHomepageFeaturedProducts() {
  const featuredGrid = document.getElementById("featured-products-grid");
  if (!featuredGrid || !window.Store) return;

  const Store = window.Store;
  const featuredProducts = Store.getActiveProducts().slice(0, 4);

  featuredGrid.innerHTML = featuredProducts
    .map((product) => {
      const isLimitedStock =
        Number.isFinite(Number(product.stock)) &&
        product.stock !== null &&
        product.stock !== "" &&
        Number(product.stock) <= 5;
      return `
    <article class="card product-card">
      <div class="product-image-wrap">
        <span class="product-tag">${Store.escapeHTML(product.category)}</span>
        <span class="product-stock ${isLimitedStock ? "is-limited" : ""}">
          ${isLimitedStock ? "Limited Stock" : "In Stock"}
        </span>
        <img
          src="${Store.escapeHTML(product.image)}"
          alt="${Store.escapeHTML(product.name)}"
        />
      </div>
      <div class="product-body">
        <h3 class="product-title">${Store.escapeHTML(product.name)}</h3>
        <p class="product-desc">${Store.escapeHTML(product.description)}</p>
        <div class="product-price-row">
          <span class="product-price">${Store.formatNaira(product.price)}</span>
        </div>
        <div class="product-card-actions">
          <button type="button" class="btn btn-outline btn-sm quick-view-btn"
            data-product-id="${Store.escapeHTML(product.id)}">Quick View</button>
          <a href="product-detail.html?id=${encodeURIComponent(product.id)}"
            class="btn btn-outline btn-sm">Details</a>
          <button type="button" class="btn btn-primary btn-sm add-to-cart-btn"
            data-product-id="${Store.escapeHTML(product.id)}">Add to Cart</button>
        </div>
      </div>
    </article>
  `;
    })
    .join("");
}

/**
 * 5. Contact Form Validation
 * Validates Full Name, Email, Subject, and Message on contact.html.
 * Displays inline field errors and a success confirmation banner when valid.
 */
function initContactFormValidation() {
  const contactForm = document.getElementById("contact-form");
  if (!contactForm) return;

  const fullNameInput = document.getElementById("full-name");
  const emailInput = document.getElementById("email");
  const subjectInput = document.getElementById("subject");
  const messageInput = document.getElementById("message");
  const feedbackBanner = document.getElementById("form-feedback");

  const fields = [
    {
      input: fullNameInput,
      errorEl: document.getElementById("full-name-error"),
      validate: (value) => {
        if (!value) return "Please enter your full name.";
        if (value.length < 2) return "Full name must be at least 2 characters.";
        return "";
      },
    },
    {
      input: emailInput,
      errorEl: document.getElementById("email-error"),
      validate: (value) => {
        if (!value) return "Please enter your email address.";
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
        if (!emailPattern.test(value)) {
          return "Please enter a valid email address (e.g., name@example.com).";
        }
        return "";
      },
    },
    {
      input: subjectInput,
      errorEl: document.getElementById("subject-error"),
      validate: (value) => {
        if (!value) return "Please enter a subject for your inquiry.";
        if (value.length < 3) return "Subject must be at least 3 characters.";
        return "";
      },
    },
    {
      input: messageInput,
      errorEl: document.getElementById("message-error"),
      validate: (value) => {
        if (!value) return "Please enter your message.";
        if (value.length < 10) {
          return "Message should be at least 10 characters long.";
        }
        return "";
      },
    },
  ];

  function validateField(field) {
    const trimmedValue = field.input.value.trim();
    const errorMessage = field.validate(trimmedValue);

    if (errorMessage) {
      field.input.classList.add("is-invalid");
      field.input.setAttribute("aria-invalid", "true");
      if (field.errorEl) field.errorEl.textContent = errorMessage;
      return false;
    }

    field.input.classList.remove("is-invalid");
    field.input.removeAttribute("aria-invalid");
    if (field.errorEl) field.errorEl.textContent = "";
    return true;
  }

  fields.forEach((field) => {
    field.input.addEventListener("input", () => {
      if (field.input.classList.contains("is-invalid")) {
        validateField(field);
      }
    });
  });

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    let isFormValid = true;
    let firstInvalidField = null;

    fields.forEach((field) => {
      const valid = validateField(field);
      if (!valid) {
        isFormValid = false;
        if (!firstInvalidField) firstInvalidField = field.input;
      }
    });

    if (!isFormValid) {
      if (feedbackBanner) {
        feedbackBanner.className = "form-feedback is-error";
        feedbackBanner.textContent =
          "Please fix the highlighted errors below before sending your message.";
      }
      if (firstInvalidField) firstInvalidField.focus();
      return;
    }

    const senderName = fullNameInput.value.trim();
    if (feedbackBanner) {
      feedbackBanner.className = "form-feedback is-success";
      feedbackBanner.textContent = `Thank you, ${senderName}! Your message has been received by our Lekki team. We will reply shortly.`;
    }

    contactForm.reset();
  });
}
