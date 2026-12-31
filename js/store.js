/**
 * NovaTech - Shared Data Store (js/store.js)
 * Centralizes products, categories, and shopping cart state in localStorage.
 * Exposes window.Store so every page shares one consistent source of truth.
 */

"use strict";

(function (global) {
  const STORAGE_KEYS = {
    PRODUCTS: "novatech_products",
    CATEGORIES: "novatech_categories",
    CART: "novatech_cart",
    ORDERS: "novatech_orders",
    ADMIN_SESSION: "novatech_admin_auth",
  };

  /**
   * Default 4 product categories seeded on first visit.
   */
  const DEFAULT_CATEGORIES = [
    "Smartphones",
    "Laptops",
    "Audio",
    "Accessories",
  ];

  /**
   * Default 8 tech products seeded on first visit.
   * Each product includes an active boolean and structured specifications.
   */
  const DEFAULT_PRODUCTS = [
    {
      id: "nt-laptop-01",
      name: 'ProBook Ultra 14" (16GB / 512GB)',
      category: "Laptops",
      price: 1450000,
      stock: 12,
      active: true,
      image:
        "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=900&q=80",
      description:
        "Lightweight aluminum ultrabook built for developers, creators, and busy executives.",
      fullDescription:
        "Engineered for all-day mobile productivity across Lagos, the ProBook Ultra 14 pairs a crisp anti-glare IPS display with rapid NVMe storage and silent thermal cooling. Pre-tested by our Lekki engineers with genuine local warranty support.",
      specs: {
        Processor: "14th Gen Intel Core Ultra 7",
        Memory: "16GB LPDDR5X RAM",
        Storage: "512GB PCIe Gen 4 NVMe SSD",
        "Battery Life": "Up to 15 hours (USB-C fast charge)",
        Warranty: "1-Year NovaTech Official Warranty",
      },
    },
    {
      id: "nt-phone-01",
      name: "NovaPhone X15 Pro (256GB)",
      category: "Smartphones",
      price: 1180000,
      stock: 9,
      active: true,
      image:
        "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=900&q=80",
      description:
        "6.7-inch OLED flagship smartphone with triple pro-grade camera and 5G connectivity.",
      fullDescription:
        "Factory-unlocked for all Nigerian 4G/5G networks, the NovaPhone X15 Pro delivers flagship photography, ceramic shield durability, and rapid 45W wired and wireless charging.",
      specs: {
        Display: '6.7" 120Hz LTPO OLED',
        Storage: "256GB UFS 4.0",
        Camera: "50MP Main + 48MP Ultrawide + 12MP Telephoto",
        "Battery Life": "5,000mAh (Up to 28 hours video)",
        Warranty: "1-Year Official Manufacturer Warranty",
      },
    },
    {
      id: "nt-audio-01",
      name: "StudioPulse ANC Headphones",
      category: "Audio",
      price: 185000,
      stock: 20,
      active: true,
      image:
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80",
      description:
        "Hybrid active noise cancellation headphones with 40-hour battery and studio clarity.",
      fullDescription:
        "Block out traffic and office chatter with adaptive hybrid ANC. Memory-foam ear cushions, dual-device Bluetooth 5.3 pairing, and beamforming call mics make it ideal for remote work and travel.",
      specs: {
        Drivers: "40mm Custom Dynamic Drivers",
        Connectivity: "Bluetooth 5.3 + USB-C / 3.5mm Aux",
        "Battery Life": "40 hours (ANC On) / 55 hours (ANC Off)",
        Charging: "10-min quick charge gives 5 hours",
        Warranty: "12-Month Replacement Warranty",
      },
    },
    {
      id: "nt-acc-01",
      name: "KeyCraft Wireless Mechanical Keyboard",
      category: "Accessories",
      price: 95000,
      stock: 25,
      active: true,
      image:
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80",
      description:
        "Compact multi-device Bluetooth mechanical keyboard with hot-swappable tactile switches.",
      fullDescription:
        "Built for coders and writers, KeyCraft connects seamlessly across up to 3 devices (macOS, Windows, iPadOS) with solid aluminum framing and crisp white backlighting.",
      specs: {
        Layout: "75% Compact (84 Keys)",
        Switches: "Hot-Swappable Tactile Brown",
        Connectivity: "Bluetooth 5.1 / USB-C Wired",
        "Battery Life": "4,000mAh (Up to 3 weeks per charge)",
        Warranty: "6-Month NovaTech Hardware Warranty",
      },
    },
    {
      id: "nt-laptop-02",
      name: 'WorkStation Blade 16" (32GB / 1TB)',
      category: "Laptops",
      price: 2350000,
      stock: 5,
      active: true,
      image:
        "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=900&q=80",
      description:
        "High-performance engineering laptop for 4K editing, CAD rendering, and heavy workloads.",
      fullDescription:
        "Designed for creative studios, architects, and software teams, the WorkStation Blade 16 combines dedicated RTX graphics with factory-calibrated color accuracy and expandable dual M.2 slots.",
      specs: {
        Processor: "AMD Ryzen 9 Pro / RTX 4070 GPU",
        Memory: "32GB DDR5-5600 RAM",
        Storage: "1TB NVMe Gen 4 SSD",
        "Battery Life": "Up to 10 hours + 240W Slim Adapter",
        Warranty: "1-Year Pro Support & Diagnostics",
      },
    },
    {
      id: "nt-phone-02",
      name: "GalaxyLite S24 FE (128GB)",
      category: "Smartphones",
      price: 690000,
      stock: 14,
      active: true,
      image:
        "https://images.unsplash.com/photo-1598327105666-5b89351aff97?auto=format&fit=crop&w=900&q=80",
      description:
        "Sleek 5G daily smartphone with bright AMOLED display, dual SIM, and IP68 water resistance.",
      fullDescription:
        "A balanced everyday flagship featuring smooth 120Hz scrolling, AI-assisted night photography, dual physical SIM + eSIM support, and guaranteed OS security updates.",
      specs: {
        Display: '6.4" Dynamic AMOLED 2X (120Hz)',
        Storage: "128GB Internal + 8GB RAM",
        SIM: "Dual SIM + eSIM (Unlocked)",
        "Battery Life": "4,700mAh with 25W Fast Charge",
        Warranty: "1-Year Local Service Warranty",
      },
    },
    {
      id: "nt-audio-02",
      name: "AirBeat True Wireless Earbuds",
      category: "Audio",
      price: 78000,
      stock: 28,
      active: true,
      image:
        "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=900&q=80",
      description:
        "Sweat-resistant wireless earbuds with pocket USB-C charging case and low-latency mode.",
      fullDescription:
        "Engineered for gym sessions, commutes, and crisp voice calls. IPX5 splash resistance protects against rain and sweat while environmental noise reduction keeps your voice clear.",
      specs: {
        Resistance: "IPX5 Water & Sweat Resistant",
        Connectivity: "Bluetooth 5.3 Auto-Pair",
        "Battery Life": "7 hrs buds + 28 hrs charging case",
        Controls: "Capacitive Touch & Voice Assistant",
        Warranty: "6-Month NovaTech Warranty",
      },
    },
    {
      id: "nt-acc-02",
      name: "PowerHub 100W GaN Fast Charger",
      category: "Accessories",
      price: 48000,
      stock: 34,
      active: true,
      image:
        "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=900&q=80",
      description:
        "Compact 4-port USB-C GaN wall charger capable of powering a laptop and phone together.",
      fullDescription:
        "Replace bulky power bricks with one pocket-sized 100W Gallium Nitride adapter. Features UK 3-pin plug compatibility for Nigerian outlets and built-in surge protection.",
      specs: {
        Ports: "3x USB-C PD + 1x USB-A QC 3.0",
        "Max Output": "100W Total Power Delivery",
        Protection: "Surge, Over-voltage & Thermal Guard",
        Plug: "Nigeria/UK 3-Pin + 1.5m Braided USB-C Cable",
        Warranty: "12-Month Replacement Warranty",
      },
    },
  ];

  /**
   * Formats a number cleanly into Nigerian Naira (e.g., ₦120,000)
   * using Intl.NumberFormat('en-NG').
   */
  const nairaFormatter = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  });

  function formatNaira(amount) {
    const num = Number(amount) || 0;
    return `\u20A6${nairaFormatter.format(num)}`;
  }

  /**
   * Escapes special characters before injecting text into HTML templates.
   */
  function escapeHTML(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Reads and parses a JSON array from localStorage safely.
   */
  function readJSONArray(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Writes an array or object to localStorage safely.
   */
  function writeJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      // Fail gracefully in restricted/private browser contexts
    }
  }

  /**
   * Seeds default categories and products into localStorage if empty.
   */
  function ensureSeedData() {
    const storedCategories = readJSONArray(STORAGE_KEYS.CATEGORIES);
    if (!storedCategories || storedCategories.length === 0) {
      writeJSON(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    }

    const storedProducts = readJSONArray(STORAGE_KEYS.PRODUCTS);
    const needsSeedOrUpgrade =
      !storedProducts ||
      storedProducts.length === 0 ||
      storedProducts.some((product) => typeof product.active !== "boolean");

    if (needsSeedOrUpgrade) {
      writeJSON(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
    }
  }

  /**
   * Returns all categories stored in localStorage.
   */
  function getCategories() {
    ensureSeedData();
    return readJSONArray(STORAGE_KEYS.CATEGORIES) || DEFAULT_CATEGORIES.slice();
  }

  /**
   * Returns all products stored in localStorage (active and inactive).
   */
  function getProducts() {
    ensureSeedData();
    return readJSONArray(STORAGE_KEYS.PRODUCTS) || DEFAULT_PRODUCTS.slice();
  }

  /**
   * Saves the full product catalog array back to localStorage.
   */
  function saveProducts(products) {
    writeJSON(STORAGE_KEYS.PRODUCTS, products);
  }

  /**
   * Returns only products whose active flag is true.
   */
  function getActiveProducts() {
    return getProducts().filter((product) => product.active === true);
  }

  /**
   * Finds a single product by its string ID, or returns null if not found.
   */
  function getProductById(id) {
    if (!id) return null;
    return getProducts().find((product) => product.id === id) || null;
  }

  /**
   * Creates a new product with a unique ID and active: true,
   * prepends it to novatech_products in localStorage, and returns it.
   */
  function addProduct(productObj) {
    const products = getProducts();
    const newProduct = {
      id: Date.now().toString(),
      name: String(productObj.name || "").trim(),
      category: String(productObj.category || "").trim(),
      price: Number(productObj.price) || 0,
      description: String(productObj.description || "").trim(),
      fullDescription: String(
        productObj.fullDescription || productObj.description || ""
      ).trim(),
      specs: productObj.specs || [],
      image: String(productObj.image || "").trim(),
      active: true,
    };

    products.unshift(newProduct);
    saveProducts(products);
    return newProduct;
  }

  /**
   * Updates an existing product in novatech_products by ID.
   * Returns the updated product object, or null if not found.
   */
  function updateProduct(id, updatedFields) {
    const products = getProducts();
    const index = products.findIndex((product) => product.id === id);
    if (index === -1) return null;

    const current = products[index];
    const updatedProduct = {
      ...current,
      ...updatedFields,
      id: current.id,
    };

    products[index] = updatedProduct;
    saveProducts(products);
    return updatedProduct;
  }

  /**
   * Permanently deletes a product from novatech_products and removes any
   * matching entries from novatech_cart so no broken cart items remain.
   */
  function deleteProduct(id) {
    const remainingProducts = getProducts().filter((product) => product.id !== id);
    saveProducts(remainingProducts);
    removeFromCart(id);
  }

  /**
   * Adds a new unique category (case-insensitive check) to novatech_categories.
   * Returns { ok: boolean, message: string, categories: string[] }.
   */
  function addCategory(categoryName) {
    const trimmed = String(categoryName || "").trim();
    if (!trimmed) {
      return {
        ok: false,
        message: "Please enter a category name.",
        categories: getCategories(),
      };
    }

    const categories = getCategories();
    const duplicateExists = categories.some(
      (cat) => cat.toLowerCase() === trimmed.toLowerCase()
    );

    if (duplicateExists) {
      return {
        ok: false,
        message: `Category "${trimmed}" already exists.`,
        categories,
      };
    }

    const updatedCategories = [...categories, trimmed];
    writeJSON(STORAGE_KEYS.CATEGORIES, updatedCategories);
    return {
      ok: true,
      message: `Category "${trimmed}" added.`,
      categories: updatedCategories,
    };
  }

  /**
   * Deletes a category from novatech_categories if no products are assigned to it.
   * Returns { ok: boolean, message: string, categories: string[] }.
   */
  function deleteCategory(categoryName) {
    const target = String(categoryName || "").trim();
    const products = getProducts();
    const assignedCount = products.filter(
      (product) =>
        String(product.category || "").toLowerCase() === target.toLowerCase()
    ).length;

    const categories = getCategories();
    if (assignedCount > 0) {
      return {
        ok: false,
        message: `Cannot delete "${target}" because ${assignedCount} product(s) still use this category.`,
        categories,
      };
    }

    const updatedCategories = categories.filter(
      (cat) => cat.toLowerCase() !== target.toLowerCase()
    );
    writeJSON(STORAGE_KEYS.CATEGORIES, updatedCategories);
    return {
      ok: true,
      message: `Category "${target}" deleted.`,
      categories: updatedCategories,
    };
  }

  /**
   * Returns an array of { productId, quantity } items currently in localStorage.
   * Normalizes any legacy { id, quantity } records automatically.
   */
  function getCart() {
    const rawItems = readJSONArray(STORAGE_KEYS.CART) || [];
    return rawItems
      .map((item) => {
        const productId = item && (item.productId || item.id);
        const qty = parseInt(item && item.quantity, 10);
        if (!productId || !Number.isFinite(qty) || qty <= 0) return null;
        return { productId: String(productId), quantity: qty };
      })
      .filter(Boolean);
  }

  /**
   * Saves the shopping cart array to localStorage and refreshes the navbar badge.
   */
  function saveCart(cart) {
    writeJSON(STORAGE_KEYS.CART, cart);
    updateCartBadge();
  }

  /**
   * Adds a product by ID with the specified quantity (defaults to 1) to the cart.
   * Returns the matched product object, or null if the ID does not exist.
   */
  function addToCart(productId, qty = 1) {
    const product = getProductById(productId);
    if (!product || product.active !== true) return null;

    const quantityToAdd = Math.max(1, parseInt(qty, 10) || 1);
    const cart = getCart();
    const existingItem = cart.find((item) => item.productId === productId);

    if (existingItem) {
      existingItem.quantity += quantityToAdd;
    } else {
      cart.push({
        productId: product.id,
        quantity: quantityToAdd,
      });
    }

    saveCart(cart);
    return product;
  }

  /**
   * Updates an item's quantity in localStorage.
   * If newQty <= 0, the item is removed from the cart.
   */
  function updateCartQuantity(productId, newQty) {
    const parsedQty = parseInt(newQty, 10);
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      removeFromCart(productId);
      return;
    }

    const cart = getCart();
    const targetItem = cart.find((item) => item.productId === productId);
    if (!targetItem) return;

    targetItem.quantity = parsedQty;
    saveCart(cart);
  }

  /**
   * Removes an item from localStorage cart by productId and updates #cart-count.
   */
  function removeFromCart(productId) {
    const updatedCart = getCart().filter((item) => item.productId !== productId);
    saveCart(updatedCart);
  }

  /**
   * Empties the cart in localStorage and resets #cart-count to 0.
   */
  function clearCart() {
    saveCart([]);
  }

  /**
   * Counts total units in localStorage cart and updates #cart-count in the navbar.
   */
  function updateCartBadge() {
    const cartCountEl = document.getElementById("cart-count");
    if (!cartCountEl) return;

    const cart = getCart();
    const totalItems = cart.reduce((sum, item) => {
      const qty = Number(item && item.quantity);
      return sum + (Number.isFinite(qty) && qty > 0 ? qty : 1);
    }, 0);

    cartCountEl.textContent = String(totalItems);
  }

  /**
   * Returns recorded orders from localStorage.
   */
  function getOrders() {
    return readJSONArray(STORAGE_KEYS.ORDERS) || [];
  }

  /**
   * Prepends a new order record into localStorage.
   */
  function saveOrder(order) {
    const orders = getOrders();
    orders.unshift(order);
    writeJSON(STORAGE_KEYS.ORDERS, orders);
  }

  /**
   * Restores the default 4 categories and 8 starter products in localStorage.
   */
  function resetDemoData() {
    writeJSON(STORAGE_KEYS.CATEGORIES, DEFAULT_CATEGORIES);
    writeJSON(STORAGE_KEYS.PRODUCTS, DEFAULT_PRODUCTS);
    return {
      categories: DEFAULT_CATEGORIES.slice(),
      products: DEFAULT_PRODUCTS.slice(),
    };
  }

  let toastTimer = null;

  /**
   * Shows a brief toast notification at the bottom-right corner.
   */
  function showToast(message) {
    let toastEl = document.getElementById("store-toast");
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "store-toast";
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }

    toastEl.textContent = message;
    toastEl.classList.add("is-visible");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2400);
  }

  // Seed default data on script load so categories and products are immediately ready
  ensureSeedData();

  global.Store = {
    STORAGE_KEYS,
    DEFAULT_CATEGORIES,
    DEFAULT_PRODUCTS,
    formatNaira,
    escapeHTML,
    getProducts,
    saveProducts,
    getActiveProducts,
    getProductById,
    addProduct,
    updateProduct,
    deleteProduct,
    getCategories,
    addCategory,
    deleteCategory,
    getCart,
    saveCart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    updateCartBadge,
    getOrders,
    saveOrder,
    resetDemoData,
    showToast,
  };
})(window);
