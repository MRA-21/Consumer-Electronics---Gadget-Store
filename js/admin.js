/**
 * NovaTech - Admin Authentication & Dashboard Logic (js/admin.js)
 * Handles:
 *  1. Admin Login validation on login.html (demo credentials: admin@novatech.ng / Admin123)
 *  2. Protected Admin Dashboard on admin.html:
 *     - Quick stats & Logout
 *     - Add / Edit Product form with FileReader Base64 image encoding (>500KB guard)
 *     - Product Management Table (Edit, Activate/Deactivate toggle, Delete)
 *     - Category Management Panel (Add & guarded Delete)
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  initAdminLoginPage();
  initAdminDashboardPage();
});

/* ==========================================================================
   1. Admin Login Page (login.html)
   ========================================================================== */
function initAdminLoginPage() {
  const loginForm = document.getElementById("admin-login-form");
  if (!loginForm) return;

  const DEMO_EMAIL = "admin@novatech.ng";
  const DEMO_PASS = "Admin123";

  const emailInput = document.getElementById("admin-email");
  const passwordInput = document.getElementById("admin-password");
  const emailError = document.getElementById("admin-email-error");
  const passwordError = document.getElementById("admin-password-error");
  const loginFeedback = document.getElementById("login-feedback");

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let hasError = false;

    if (!email) {
      emailInput.classList.add("is-invalid");
      if (emailError) emailError.textContent = "Please enter your admin email.";
      hasError = true;
    } else {
      emailInput.classList.remove("is-invalid");
      if (emailError) emailError.textContent = "";
    }

    if (!password) {
      passwordInput.classList.add("is-invalid");
      if (passwordError) passwordError.textContent = "Please enter your password.";
      hasError = true;
    } else {
      passwordInput.classList.remove("is-invalid");
      if (passwordError) passwordError.textContent = "";
    }

    if (hasError) return;

    if (email.toLowerCase() === DEMO_EMAIL && password === DEMO_PASS) {
      sessionStorage.setItem("novatech_admin_auth", "true");
      window.location.href = "admin.html";
      return;
    }

    if (loginFeedback) {
      loginFeedback.className = "form-feedback is-error";
      loginFeedback.textContent =
        "Invalid email or password. Use the demo credentials shown above.";
    }
  });
}

/* ==========================================================================
   2. Protected Admin Dashboard (admin.html)
   ========================================================================== */
function initAdminDashboardPage() {
  const dashboardRoot = document.getElementById("admin-dashboard");
  if (!dashboardRoot || !window.Store) return;

  const Store = window.Store;
  const MAX_IMAGE_BYTES = 500 * 1024; // 500KB limit for localStorage health
  const FALLBACK_IMAGE_URL =
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=900&q=80";

  // Top Header & Stats
  const logoutBtn = document.getElementById("admin-logout-btn");
  const resetDemoBtn = document.getElementById("reset-demo-btn");
  const statTotalProducts = document.getElementById("stat-total-products");
  const statActiveProducts = document.getElementById("stat-active-products");
  const statTotalCategories = document.getElementById("stat-total-categories");

  // Section A: Add / Edit Product Form
  const formSection = document.getElementById("product-form-section");
  const formHeading = document.getElementById("product-form-heading");
  const productForm = document.getElementById("product-crud-form");
  const formFeedback = document.getElementById("product-form-feedback");
  const nameInput = document.getElementById("prod-name");
  const categorySelect = document.getElementById("prod-category");
  const priceInput = document.getElementById("prod-price");
  const descriptionInput = document.getElementById("prod-description");
  const specsInput = document.getElementById("prod-specs");
  const imageFileInput = document.getElementById("prod-image-file");
  const fileWarningEl = document.getElementById("prod-file-warning");
  const imageUrlInput = document.getElementById("prod-image-url");
  const imagePreview = document.getElementById("prod-image-preview");
  const imagePlaceholder = document.getElementById("prod-image-placeholder");
  const submitBtn = document.getElementById("prod-submit-btn");
  const cancelEditBtn = document.getElementById("prod-cancel-edit-btn");

  // Section B: Product Table
  const productsTbody = document.getElementById("admin-products-tbody");

  // Section C: Category Management
  const addCategoryForm = document.getElementById("add-category-form");
  const newCategoryInput = document.getElementById("new-category-name");
  const categoryFeedback = document.getElementById("category-feedback");
  const categoryListEl = document.getElementById("category-management-list");

  // Component state for Edit mode and Base64 image data
  let editingProductId = null;
  let uploadedImageDataUrl = "";

  /**
   * Updates the live thumbnail preview box from either a Data URL or image URL.
   */
  function updateImagePreview(src) {
    if (src) {
      imagePreview.src = src;
      imagePreview.classList.remove("is-hidden");
      imagePlaceholder.classList.add("is-hidden");
    } else {
      imagePreview.src = "";
      imagePreview.classList.add("is-hidden");
      imagePlaceholder.classList.remove("is-hidden");
    }
  }

  /**
   * Converts specs input (comma-separated or multiline) into a clean array of strings.
   */
  function parseSpecsInput(rawText) {
    return String(rawText || "")
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  /**
   * Formats existing specs (object or array) back into readable lines for Edit mode.
   */
  function formatSpecsForTextarea(specs) {
    if (Array.isArray(specs)) {
      return specs.join("\n");
    }
    if (specs && typeof specs === "object") {
      return Object.entries(specs)
        .map(([key, val]) => `${key}: ${val}`)
        .join("\n");
    }
    return "";
  }

  /**
   * Resets Section A back to "Add New Product" mode.
   */
  function resetProductForm() {
    editingProductId = null;
    uploadedImageDataUrl = "";
    productForm.reset();
    formHeading.textContent = "Add New Product";
    submitBtn.textContent = "Add Product";
    cancelEditBtn.classList.add("is-hidden");
    fileWarningEl.className = "file-hint";
    fileWarningEl.textContent =
      "Recommended: JPG/PNG/WebP under 500KB to keep localStorage fast.";
    updateImagePreview("");
  }

  /**
   * Populates the Category dropdown in Section A and the Category list in Section C.
   */
  function renderCategoriesUI() {
    const categories = Store.getCategories();
    const products = Store.getProducts();
    const previousSelection = categorySelect.value;

    categorySelect.innerHTML = categories
      .map(
        (cat) =>
          `<option value="${Store.escapeHTML(cat)}">${Store.escapeHTML(cat)}</option>`
      )
      .join("");

    if (previousSelection && categories.includes(previousSelection)) {
      categorySelect.value = previousSelection;
    }

    categoryListEl.innerHTML = categories
      .map((cat) => {
        const count = products.filter(
          (p) => String(p.category || "").toLowerCase() === cat.toLowerCase()
        ).length;

        return `
          <li class="category-chip">
            <div>
              <strong>${Store.escapeHTML(cat)}</strong>
              <span class="category-count">(${count} product${count === 1 ? "" : "s"})</span>
            </div>
            <button
              type="button"
              class="remove-btn delete-category-btn"
              data-category="${Store.escapeHTML(cat)}"
            >
              Delete
            </button>
          </li>
        `;
      })
      .join("");
  }

  /**
   * Updates the 3 summary stat cards in the Top Admin Header Bar.
   */
  function renderStats() {
    const products = Store.getProducts();
    const activeCount = products.filter((p) => p.active === true).length;
    const categories = Store.getCategories();

    statTotalProducts.textContent = String(products.length);
    statActiveProducts.textContent = String(activeCount);
    statTotalCategories.textContent = String(categories.length);
  }

  /**
   * Renders all products (active and deactivated) into Section B's table.
   */
  function renderProductsTable() {
    const products = Store.getProducts();

    if (products.length === 0) {
      productsTbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; color: var(--color-text-muted);">
            No products found. Add your first gadget using the form above.
          </td>
        </tr>
      `;
      return;
    }

    productsTbody.innerHTML = products
      .map((product) => {
        const isActive = product.active === true;
        const statusClass = isActive ? "is-active" : "is-inactive";
        const statusLabel = isActive ? "Active" : "Inactive";
        const toggleLabel = isActive ? "Deactivate" : "Activate";
        const safeId = Store.escapeHTML(product.id);

        return `
          <tr>
            <td>
              <img
                src="${Store.escapeHTML(product.image)}"
                alt="${Store.escapeHTML(product.name)}"
                class="table-thumb"
              />
            </td>
            <td><strong>${Store.escapeHTML(product.name)}</strong></td>
            <td>${Store.escapeHTML(product.category)}</td>
            <td>${Store.formatNaira(product.price)}</td>
            <td>
              <span class="status-badge ${statusClass}">${statusLabel}</span>
            </td>
            <td>
              <div class="table-actions">
                <button
                  type="button"
                  class="btn btn-outline btn-sm edit-product-btn"
                  data-id="${safeId}"
                >
                  Edit
                </button>
                <button
                  type="button"
                  class="btn btn-outline btn-sm toggle-status-btn"
                  data-id="${safeId}"
                >
                  ${toggleLabel}
                </button>
                <button
                  type="button"
                  class="btn btn-danger-outline btn-sm delete-product-btn"
                  data-id="${safeId}"
                >
                  Delete
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  /**
   * Refreshes all dashboard views together after any CRUD change.
   */
  function refreshDashboard() {
    renderStats();
    renderCategoriesUI();
    renderProductsTable();
  }

  // Logout button
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem("novatech_admin_auth");
      window.location.href = "login.html";
    });
  }

  // Reset Demo Data button (restores 8 starter products & 4 categories)
  if (resetDemoBtn) {
    resetDemoBtn.addEventListener("click", () => {
      const confirmed = window.confirm(
        "Reset the store catalog to the default 8 starter products and 4 categories?"
      );
      if (!confirmed) return;

      Store.resetDemoData();
      resetProductForm();
      formFeedback.className = "form-feedback is-success";
      formFeedback.textContent =
        "Demo catalog restored (8 starter products and 4 categories).";
      categoryFeedback.className = "form-feedback";
      categoryFeedback.textContent = "";
      refreshDashboard();
      Store.showToast("Demo data restored.");
    });
  }

  // Local image upload converted via FileReader.readAsDataURL() with 500KB guard
  imageFileInput.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      const sizeKb = Math.round(file.size / 1024);
      fileWarningEl.className = "file-warning";
      fileWarningEl.textContent = `Warning: "${file.name}" is ${sizeKb}KB (over 500KB). Please choose a smaller image or paste an Image URL to avoid localStorage quota issues.`;
      imageFileInput.value = "";
      return;
    }

    fileWarningEl.className = "file-hint";
    fileWarningEl.textContent = `Loaded "${file.name}" (${Math.round(
      file.size / 1024
    )}KB).`;

    const reader = new FileReader();
    reader.onload = (loadEvent) => {
      uploadedImageDataUrl = String(loadEvent.target.result || "");
      imageUrlInput.value = "";
      updateImagePreview(uploadedImageDataUrl);
    };
    reader.readAsDataURL(file);
  });

  // Live preview when typing or pasting an Image URL
  imageUrlInput.addEventListener("input", () => {
    const typedUrl = imageUrlInput.value.trim();
    if (typedUrl) {
      uploadedImageDataUrl = "";
      imageFileInput.value = "";
    }
    updateImagePreview(typedUrl);
  });

  // Cancel Edit button
  cancelEditBtn.addEventListener("click", () => {
    resetProductForm();
    formFeedback.className = "form-feedback";
    formFeedback.textContent = "";
  });

  // Add / Update Product form submit
  productForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const category = categorySelect.value;
    const price = Number(priceInput.value);
    const description = descriptionInput.value.trim();
    const specs = parseSpecsInput(specsInput.value);
    const imageUrl = imageUrlInput.value.trim();
    const finalImage = uploadedImageDataUrl || imageUrl || FALLBACK_IMAGE_URL;

    if (!name || !category || !Number.isFinite(price) || price <= 0 || !description) {
      formFeedback.className = "form-feedback is-error";
      formFeedback.textContent =
        "Please complete Product Name, Category, a valid Price (> 0), and Short Description.";
      return;
    }

    if (editingProductId) {
      Store.updateProduct(editingProductId, {
        name,
        category,
        price,
        description,
        fullDescription: description,
        specs,
        image: finalImage,
      });

      formFeedback.className = "form-feedback is-success";
      formFeedback.textContent = `"${name}" has been updated.`;
      resetProductForm();
    } else {
      Store.addProduct({
        name,
        category,
        price,
        description,
        fullDescription: description,
        specs,
        image: finalImage,
      });

      formFeedback.className = "form-feedback is-success";
      formFeedback.textContent = `"${name}" has been added to the catalog.`;
      resetProductForm();
    }

    refreshDashboard();
  });

  // Table Row Actions (Edit, Activate/Deactivate, Delete) via Event Delegation
  productsTbody.addEventListener("click", (event) => {
    const editBtn = event.target.closest(".edit-product-btn");
    const toggleBtn = event.target.closest(".toggle-status-btn");
    const deleteBtn = event.target.closest(".delete-product-btn");

    if (editBtn) {
      const product = Store.getProductById(editBtn.dataset.id);
      if (!product) return;

      editingProductId = product.id;
      nameInput.value = product.name;
      if (Store.getCategories().includes(product.category)) {
        categorySelect.value = product.category;
      }
      priceInput.value = String(product.price);
      descriptionInput.value = product.description;
      specsInput.value = formatSpecsForTextarea(product.specs);

      imageFileInput.value = "";
      if (String(product.image || "").startsWith("data:")) {
        uploadedImageDataUrl = product.image;
        imageUrlInput.value = "";
      } else {
        uploadedImageDataUrl = "";
        imageUrlInput.value = product.image || "";
      }
      updateImagePreview(product.image);

      formHeading.textContent = "Edit Product";
      submitBtn.textContent = "Update Product";
      cancelEditBtn.classList.remove("is-hidden");
      formFeedback.className = "form-feedback";
      formFeedback.textContent = "";

      formSection.scrollIntoView({ behavior: "smooth", block: "start" });
      nameInput.focus();
      return;
    }

    if (toggleBtn) {
      const product = Store.getProductById(toggleBtn.dataset.id);
      if (!product) return;

      const nextStatus = !(product.active === true);
      Store.updateProduct(product.id, { active: nextStatus });
      refreshDashboard();
      Store.showToast(
        `${product.name} is now ${nextStatus ? "Active" : "Inactive"}.`
      );
      return;
    }

    if (deleteBtn) {
      const product = Store.getProductById(deleteBtn.dataset.id);
      if (!product) return;

      const confirmed = window.confirm(
        `Permanently delete "${product.name}"? This will also remove it from any active shopping cart.`
      );
      if (!confirmed) return;

      Store.deleteProduct(product.id);
      if (editingProductId === product.id) {
        resetProductForm();
      }
      refreshDashboard();
      Store.showToast(`"${product.name}" deleted.`);
    }
  });

  // Section C: Add Category
  addCategoryForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const result = Store.addCategory(newCategoryInput.value);

    if (result.ok) {
      categoryFeedback.className = "form-feedback is-success";
      categoryFeedback.textContent = result.message;
      newCategoryInput.value = "";
      refreshDashboard();
    } else {
      categoryFeedback.className = "form-feedback is-error";
      categoryFeedback.textContent = result.message;
    }
  });

  // Section C: Delete Category (blocked if products still use it)
  categoryListEl.addEventListener("click", (event) => {
    const deleteCatBtn = event.target.closest(".delete-category-btn");
    if (!deleteCatBtn) return;

    const categoryName = deleteCatBtn.dataset.category;
    const result = Store.deleteCategory(categoryName);

    if (result.ok) {
      categoryFeedback.className = "form-feedback is-success";
      categoryFeedback.textContent = result.message;
      refreshDashboard();
    } else {
      categoryFeedback.className = "form-feedback is-error";
      categoryFeedback.textContent = result.message;
    }
  });

  refreshDashboard();
}
