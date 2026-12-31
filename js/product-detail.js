/**
 * NovaTech - Product Details Page Logic (js/product-detail.js)
 * Powers product-detail.html:
 *  - Reads ?id= from the URL query string
 *  - Displays product image, Naira price, full description, and specs list
 *  - Manages - / + quantity selector (min 1) and Add to Cart action
 *  - Shows a friendly "Product not found" view if ID is missing/invalid/inactive
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const detailContainer = document.getElementById("product-detail-view");
  const notFoundView = document.getElementById("product-not-found");
  const relatedSection = document.getElementById("related-products-section");
  const relatedGrid = document.getElementById("related-products-grid");
  if (!detailContainer || !window.Store) return;

  const Store = window.Store;
  const params = new URLSearchParams(window.location.search);
  const productId = params.get("id");
  const product = Store.getProductById(productId);

  // Gracefully handle missing, invalid, or inactive product IDs
  if (!product || product.active !== true) {
    detailContainer.classList.add("is-hidden");
    if (relatedSection) relatedSection.classList.add("is-hidden");
    if (notFoundView) notFoundView.classList.remove("is-hidden");
    document.title = "Product Not Found | NovaTech";
    return;
  }

  document.title = `${product.name} | NovaTech`;

  // Populate DOM elements safely
  const imageEl = document.getElementById("detail-image");
  const categoryEl = document.getElementById("detail-category");
  const titleEl = document.getElementById("detail-title");
  const priceEl = document.getElementById("detail-price");
  const descEl = document.getElementById("detail-description");
  const specsListEl = document.getElementById("detail-specs-list");

  const qtyDecreaseBtn = document.getElementById("qty-decrease");
  const qtyIncreaseBtn = document.getElementById("qty-increase");
  const qtyInput = document.getElementById("detail-qty");
  const addToCartBtn = document.getElementById("detail-add-to-cart");

  if (imageEl) {
    imageEl.src = product.image;
    imageEl.alt = product.name;
  }
  if (categoryEl) categoryEl.textContent = product.category;
  if (titleEl) titleEl.textContent = product.name;
  if (priceEl) priceEl.textContent = Store.formatNaira(product.price);
  if (descEl) {
    descEl.textContent = product.fullDescription || product.description;
  }

  // Render key specifications (supports object key/value pairs or array of strings)
  if (specsListEl) {
    const specs = product.specs;
    if (Array.isArray(specs)) {
      specsListEl.innerHTML = specs
        .map((spec) => `<li>${Store.escapeHTML(spec)}</li>`)
        .join("");
    } else if (specs && typeof specs === "object") {
      specsListEl.innerHTML = Object.entries(specs)
        .map(
          ([label, value]) => `
        <li>
          <strong>${Store.escapeHTML(label)}:</strong>
          <span>${Store.escapeHTML(value)}</span>
        </li>
      `
        )
        .join("");
    } else {
      specsListEl.innerHTML = `
        <li><strong>Category:</strong> <span>${Store.escapeHTML(product.category)}</span></li>
        <li><strong>Warranty:</strong> <span>Standard NovaTech Warranty</span></li>
      `;
    }
  }

  /**
   * Ensures quantity input stays a valid integer >= 1.
   */
  function getValidQuantity() {
    const parsed = parseInt(qtyInput.value, 10);
    const validQty = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
    qtyInput.value = String(validQty);
    return validQty;
  }

  if (qtyDecreaseBtn && qtyInput) {
    qtyDecreaseBtn.addEventListener("click", () => {
      const current = getValidQuantity();
      qtyInput.value = String(Math.max(1, current - 1));
    });
  }

  if (qtyIncreaseBtn && qtyInput) {
    qtyIncreaseBtn.addEventListener("click", () => {
      const current = getValidQuantity();
      qtyInput.value = String(current + 1);
    });
  }

  if (qtyInput) {
    qtyInput.addEventListener("change", getValidQuantity);
  }

  if (addToCartBtn) {
    addToCartBtn.dataset.productId = product.id;
  }

  /**
   * Renders up to 4 related active products below the main product details.
   * Prioritizes items in the same category, then fills remaining slots with
   * other active products if fewer than 4 match the same category.
   */
  function renderRelatedProducts() {
    if (!relatedSection || !relatedGrid) return;

    const otherActive = Store.getActiveProducts().filter(
      (item) => item.id !== product.id
    );

    if (otherActive.length === 0) {
      relatedSection.classList.add("is-hidden");
      return;
    }

    const sameCategory = otherActive.filter(
      (item) => item.category === product.category
    );
    const relatedProducts = sameCategory.slice(0, 4);

    if (relatedProducts.length < 4) {
      const selectedIds = new Set(relatedProducts.map((item) => item.id));
      const fallbackProducts = otherActive.filter(
        (item) => !selectedIds.has(item.id)
      );
      relatedProducts.push(
        ...fallbackProducts.slice(0, 4 - relatedProducts.length)
      );
    }

    relatedSection.classList.remove("is-hidden");
    relatedGrid.innerHTML = relatedProducts
      .map((item) => {
        const isLimitedStock =
          Number.isFinite(Number(item.stock)) &&
          item.stock !== null &&
          item.stock !== "" &&
          Number(item.stock) <= 5;
        return `
      <article class="card product-card">
        <div class="product-image-wrap">
          <span class="product-tag">${Store.escapeHTML(item.category)}</span>
          <span class="product-stock ${isLimitedStock ? "is-limited" : ""}">
            ${isLimitedStock ? "Limited Stock" : "In Stock"}
          </span>
          <img
            src="${Store.escapeHTML(item.image)}"
            alt="${Store.escapeHTML(item.name)}"
          />
        </div>
        <div class="product-body">
          <h3 class="product-title">${Store.escapeHTML(item.name)}</h3>
          <div class="product-price-row">
            <span class="product-price">${Store.formatNaira(item.price)}</span>
          </div>
          <div class="product-card-actions">
            <button type="button" class="btn btn-outline btn-sm quick-view-btn"
              data-product-id="${Store.escapeHTML(item.id)}">
              Quick View
            </button>
            <a
              href="product-detail.html?id=${encodeURIComponent(item.id)}"
              class="btn btn-outline btn-sm"
            >
              View Details
            </a>
            <button
              type="button"
              class="btn btn-primary btn-sm add-to-cart-btn"
              data-product-id="${Store.escapeHTML(item.id)}"
            >
              Add to Cart
            </button>
          </div>
        </div>
      </article>
    `;
      })
      .join("");
  }

  renderRelatedProducts();
});
