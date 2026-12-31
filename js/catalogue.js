/**
 * NovaTech - Product Catalogue Page Logic (js/catalogue.js)
 * Powers products.html:
 *  - Dynamically populates category filter pills from Store.getCategories()
 *  - Filters active products in real time by search text (name/description) and category
 *  - Sorts products by price if selected
 *  - Handles "Add to Cart" button clicks with inline "Added!" feedback
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const productsGrid = document.getElementById("products-grid");
  if (!productsGrid || !window.Store) return;

  const Store = window.Store;
  const categoryFiltersContainer = document.getElementById("category-filters");
  const searchInput = document.getElementById("product-search");
  const sortSelect = document.getElementById("product-sort");
  const countLabel = document.getElementById("catalog-count");
  const emptyState = document.getElementById("catalog-empty");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");

  let activeCategory = "All";
  let searchQuery = "";
  let sortOrder = "default";

  /**
   * Builds the category filter buttons dynamically from Store.getCategories(),
   * prefixed with an "All" option.
   */
  function renderCategoryFilters() {
    if (!categoryFiltersContainer) return;

    const categories = ["All", ...Store.getCategories()];
    categoryFiltersContainer.innerHTML = categories
      .map((category) => {
        const isActive = category === activeCategory ? "is-active" : "";
        return `
          <button
            type="button"
            class="filter-btn ${isActive}"
            data-category="${Store.escapeHTML(category)}"
          >
            ${Store.escapeHTML(category)}
          </button>
        `;
      })
      .join("");
  }

  /**
   * Filters active products by category and search input, applies sorting,
   * and renders product cards or the empty state message.
   */
  function renderCatalogue() {
    const activeProducts = Store.getActiveProducts();
    const query = searchQuery.toLowerCase();

    let filtered = activeProducts.filter((product) => {
      const matchesCategory =
        activeCategory === "All" || product.category === activeCategory;
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    if (sortOrder === "price-asc") {
      filtered = filtered.slice().sort((a, b) => a.price - b.price);
    } else if (sortOrder === "price-desc") {
      filtered = filtered.slice().sort((a, b) => b.price - a.price);
    }

    if (countLabel) {
      countLabel.textContent = `Showing ${filtered.length} of ${activeProducts.length} products`;
    }

    if (filtered.length === 0) {
      productsGrid.innerHTML = "";
      if (emptyState) emptyState.classList.remove("is-hidden");
      return;
    }

    if (emptyState) emptyState.classList.add("is-hidden");

    productsGrid.innerHTML = filtered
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
          <h2 class="product-title">${Store.escapeHTML(product.name)}</h2>
          <p class="product-desc">${Store.escapeHTML(product.description)}</p>
          <div class="product-price-row">
            <span class="product-price">${Store.formatNaira(product.price)}</span>
          </div>
          <div class="product-card-actions">
            <button type="button" class="btn btn-outline btn-sm quick-view-btn"
              data-product-id="${Store.escapeHTML(product.id)}">
              Quick View
            </button>
            <a
              href="product-detail.html?id=${encodeURIComponent(product.id)}"
              class="btn btn-outline btn-sm"
            >
              View Details
            </a>
            <button
              type="button"
              class="btn btn-primary btn-sm add-to-cart-btn"
              data-product-id="${Store.escapeHTML(product.id)}"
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

  // Handle category filter clicks via event delegation
  if (categoryFiltersContainer) {
    categoryFiltersContainer.addEventListener("click", (event) => {
      const btn = event.target.closest(".filter-btn");
      if (!btn) return;

      activeCategory = btn.dataset.category || "All";
      categoryFiltersContainer
        .querySelectorAll(".filter-btn")
        .forEach((el) => el.classList.toggle("is-active", el === btn));
      renderCatalogue();
    });
  }

  // Real-time search as the user types
  if (searchInput) {
    searchInput.addEventListener("input", (event) => {
      searchQuery = event.target.value.trim();
      renderCatalogue();
    });
  }

  // Price sort dropdown
  if (sortSelect) {
    sortSelect.addEventListener("change", (event) => {
      sortOrder = event.target.value;
      renderCatalogue();
    });
  }

  // Reset filters button in empty state
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      activeCategory = "All";
      searchQuery = "";
      sortOrder = "default";
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "default";
      renderCategoryFilters();
      renderCatalogue();
    });
  }

  renderCategoryFilters();
  renderCatalogue();
});
