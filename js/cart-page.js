/**
 * NovaTech - Shopping Cart & Order Summary Logic (js/cart-page.js)
 * Powers cart.html:
 *  - Looks up live product details via Store.getProductById(productId)
 *  - Calculates line subtotals, cart subtotal, Lagos delivery fee, and grand total
 *  - Handles quantity +/- updates, item removal, and clearing the cart
 *  - Validates customer delivery details for both "Place Order" (modal receipt)
 *    and "Complete Order via WhatsApp" (pre-filled wa.me link in a new tab)
 */

"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const cartItemsList = document.getElementById("cart-items-list");
  if (!cartItemsList || !window.Store) return;

  const Store = window.Store;

  // Delivery pricing rules (easy to adjust and explain)
  const FREE_DELIVERY_THRESHOLD = 200000;
  const LAGOS_DELIVERY_FEE = 5000;
  const WHATSAPP_NUMBER = "2348000000000";

  // DOM References
  const cartContentEl = document.getElementById("cart-content");
  const cartEmptyEl = document.getElementById("cart-empty");
  const subtotalEl = document.getElementById("summary-subtotal");
  const deliveryEl = document.getElementById("summary-delivery");
  const totalEl = document.getElementById("summary-total");
  const deliveryNoteEl = document.getElementById("delivery-note");
  const clearCartBtn = document.getElementById("clear-cart-btn");

  const checkoutForm = document.getElementById("checkout-form");
  const nameInput = document.getElementById("checkout-name");
  const phoneInput = document.getElementById("checkout-phone");
  const addressInput = document.getElementById("checkout-address");
  const notesInput = document.getElementById("checkout-notes");
  const whatsappOrderBtn = document.getElementById("whatsapp-order-btn");

  // Receipt Modal DOM References
  const receiptModal = document.getElementById("order-receipt-modal");
  const receiptCloseBtn = document.getElementById("receipt-close-btn");
  const receiptDoneBtn = document.getElementById("receipt-done-btn");
  const receiptRefEl = document.getElementById("receipt-ref");
  const receiptCustomerEl = document.getElementById("receipt-customer");
  const receiptAddressEl = document.getElementById("receipt-address");
  const receiptItemsEl = document.getElementById("receipt-items");
  const receiptSubtotalEl = document.getElementById("receipt-subtotal");
  const receiptDeliveryEl = document.getElementById("receipt-delivery");
  const receiptTotalEl = document.getElementById("receipt-total");

  /**
   * Builds a clean snapshot of valid cart line items and order totals
   * by looking up each product's live data via Store.getProductById().
   */
  function getCartSummary() {
    const rawCart = Store.getCart();
    const validItems = [];

    rawCart.forEach((cartEntry) => {
      const product = Store.getProductById(cartEntry.productId);
      if (product && product.active === true) {
        const lineSubtotal = product.price * cartEntry.quantity;
        validItems.push({
          product,
          quantity: cartEntry.quantity,
          lineSubtotal,
        });
      }
    });

    const subtotal = validItems.reduce((sum, item) => sum + item.lineSubtotal, 0);
    const qualifiesFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const deliveryFee =
      validItems.length === 0 || qualifiesFreeDelivery ? 0 : LAGOS_DELIVERY_FEE;
    const grandTotal = subtotal + deliveryFee;

    return {
      items: validItems,
      subtotal,
      deliveryFee,
      qualifiesFreeDelivery,
      grandTotal,
    };
  }

  /**
   * Renders the cart item rows and updates the Order Summary totals.
   */
  function renderCartPage() {
    const summary = getCartSummary();

    if (summary.items.length === 0) {
      if (cartContentEl) cartContentEl.classList.add("is-hidden");
      if (cartEmptyEl) cartEmptyEl.classList.remove("is-hidden");
      return;
    }

    if (cartContentEl) cartContentEl.classList.remove("is-hidden");
    if (cartEmptyEl) cartEmptyEl.classList.add("is-hidden");

    cartItemsList.innerHTML = summary.items
      .map(({ product, quantity, lineSubtotal }) => {
        const safeId = Store.escapeHTML(product.id);
        const safeName = Store.escapeHTML(product.name);
        const safeImage = Store.escapeHTML(product.image);

        return `
          <article class="card cart-item" data-product-id="${safeId}">
            <img src="${safeImage}" alt="${safeName}" class="cart-item-img" />

            <div class="cart-item-details">
              <h2 class="cart-item-title">
                <a href="product-detail.html?id=${encodeURIComponent(product.id)}">
                  ${safeName}
                </a>
              </h2>
              <p class="cart-item-unit-price">
                Unit Price: ${Store.formatNaira(product.price)}
              </p>
              <p class="cart-item-subtotal">
                Line Subtotal: <strong>${Store.formatNaira(lineSubtotal)}</strong>
              </p>
            </div>

            <div class="cart-item-actions">
              <div class="qty-stepper" aria-label="Quantity for ${safeName}">
                <button
                  type="button"
                  class="qty-btn"
                  data-action="decrease"
                  data-product-id="${safeId}"
                  data-qty="${quantity}"
                  aria-label="Decrease quantity"
                >
                  &minus;
                </button>
                <span class="qty-value">${quantity}</span>
                <button
                  type="button"
                  class="qty-btn"
                  data-action="increase"
                  data-product-id="${safeId}"
                  data-qty="${quantity}"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                class="remove-btn"
                data-action="remove"
                data-product-id="${safeId}"
                aria-label="Remove ${safeName} from cart"
              >
                &times; Remove
              </button>
            </div>
          </article>
        `;
      })
      .join("");

    // Update Order Summary amounts
    if (subtotalEl) subtotalEl.textContent = Store.formatNaira(summary.subtotal);
    if (deliveryEl) {
      deliveryEl.textContent = summary.qualifiesFreeDelivery
        ? "FREE"
        : Store.formatNaira(summary.deliveryFee);
    }
    if (totalEl) totalEl.textContent = Store.formatNaira(summary.grandTotal);

    if (deliveryNoteEl) {
      if (summary.qualifiesFreeDelivery) {
        deliveryNoteEl.textContent =
          "Free Lagos Delivery applied (orders of \u20A6200,000 or more).";
      } else {
        const amountNeeded = FREE_DELIVERY_THRESHOLD - summary.subtotal;
        deliveryNoteEl.textContent = `Add ${Store.formatNaira(
          amountNeeded
        )} more for Free Lagos Delivery (otherwise \u20A65,000 flat fee).`;
      }
    }
  }

  /**
   * Validates required customer delivery fields (Full Name, Phone, Address).
   * Returns trimmed customer values if valid, or null if invalid.
   */
  function validateCustomerForm() {
    const fields = [
      {
        input: nameInput,
        errorEl: document.getElementById("checkout-name-error"),
        message: "Please enter your full name.",
      },
      {
        input: phoneInput,
        errorEl: document.getElementById("checkout-phone-error"),
        message: "Please enter your phone number.",
      },
      {
        input: addressInput,
        errorEl: document.getElementById("checkout-address-error"),
        message: "Please enter your Lagos delivery address.",
      },
    ];

    let isValid = true;
    let firstInvalidInput = null;

    fields.forEach((field) => {
      const value = field.input.value.trim();
      if (!value) {
        isValid = false;
        field.input.classList.add("is-invalid");
        if (field.errorEl) field.errorEl.textContent = field.message;
        if (!firstInvalidInput) firstInvalidInput = field.input;
      } else {
        field.input.classList.remove("is-invalid");
        if (field.errorEl) field.errorEl.textContent = "";
      }
    });

    if (!isValid) {
      if (firstInvalidInput) firstInvalidInput.focus();
      return null;
    }

    return {
      fullName: nameInput.value.trim(),
      phone: phoneInput.value.trim(),
      address: addressInput.value.trim(),
      notes: notesInput ? notesInput.value.trim() : "",
    };
  }

  /**
   * Clears inline validation errors as soon as the user types in a field.
   */
  [nameInput, phoneInput, addressInput].forEach((inputEl) => {
    if (!inputEl) return;
    inputEl.addEventListener("input", () => {
      if (inputEl.classList.contains("is-invalid") && inputEl.value.trim()) {
        inputEl.classList.remove("is-invalid");
        const errSpan = document.getElementById(`${inputEl.id}-error`);
        if (errSpan) errSpan.textContent = "";
      }
    });
  });

  /**
   * Opens the Order Confirmation Receipt Modal with itemized details.
   */
  function openReceiptModal(orderRef, customer, summary) {
    if (!receiptModal) return;

    if (receiptRefEl) receiptRefEl.textContent = orderRef;
    if (receiptCustomerEl) {
      receiptCustomerEl.textContent = `${customer.fullName} (${customer.phone})`;
    }
    if (receiptAddressEl) receiptAddressEl.textContent = customer.address;

    if (receiptItemsEl) {
      receiptItemsEl.innerHTML = summary.items
        .map(
          ({ product, quantity, lineSubtotal }) => `
        <li>
          <span>${Store.escapeHTML(product.name)} &times; ${quantity}</span>
          <strong>${Store.formatNaira(lineSubtotal)}</strong>
        </li>
      `
        )
        .join("");
    }

    if (receiptSubtotalEl) {
      receiptSubtotalEl.textContent = Store.formatNaira(summary.subtotal);
    }
    if (receiptDeliveryEl) {
      receiptDeliveryEl.textContent = summary.qualifiesFreeDelivery
        ? "FREE"
        : Store.formatNaira(summary.deliveryFee);
    }
    if (receiptTotalEl) {
      receiptTotalEl.textContent = Store.formatNaira(summary.grandTotal);
    }

    receiptModal.classList.remove("is-hidden");
    document.body.style.overflow = "hidden";
    if (receiptDoneBtn) receiptDoneBtn.focus();
  }

  function closeReceiptModal() {
    if (!receiptModal) return;
    receiptModal.classList.add("is-hidden");
    document.body.style.overflow = "";
  }

  // Event delegation for +, -, and Remove buttons on cart rows
  cartItemsList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const productId = button.dataset.productId;
    const currentQty = parseInt(button.dataset.qty, 10) || 1;

    if (action === "increase") {
      Store.updateCartQuantity(productId, currentQty + 1);
    } else if (action === "decrease") {
      Store.updateCartQuantity(productId, currentQty - 1);
    } else if (action === "remove") {
      Store.removeFromCart(productId);
      Store.showToast("Item removed from cart.");
    }

    renderCartPage();
  });

  // Clear entire cart button
  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", () => {
      Store.clearCart();
      renderCartPage();
      Store.showToast("Shopping cart cleared.");
    });
  }

  // Action 1: "Place Order" -> Validate form, show confirmation receipt, clear cart
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const summary = getCartSummary();
      if (summary.items.length === 0) return;

      const customer = validateCustomerForm();
      if (!customer) return;

      const randomCode = Math.floor(1000 + Math.random() * 9000);
      const orderRef = `#NTG-${randomCode}`;

      // Record order in localStorage for Admin Portal visibility
      Store.saveOrder({
        orderRef,
        customerName: customer.fullName,
        phone: customer.phone,
        address: customer.address,
        notes: customer.notes,
        paymentMethod: "Standard Order",
        itemsCount: summary.items.reduce((sum, item) => sum + item.quantity, 0),
        total: summary.grandTotal,
        createdAt: new Date().toLocaleDateString("en-NG"),
      });

      openReceiptModal(orderRef, customer, summary);
      Store.clearCart();
      checkoutForm.reset();
      renderCartPage();
    });
  }

  // Action 2: "Complete Order via WhatsApp" -> Validate form & open pre-filled wa.me link
  if (whatsappOrderBtn) {
    whatsappOrderBtn.addEventListener("click", () => {
      const summary = getCartSummary();
      if (summary.items.length === 0) return;

      const customer = validateCustomerForm();
      if (!customer) return;

      const itemLines = summary.items
        .map(
          ({ product, quantity, lineSubtotal }, index) =>
            `${index + 1}. ${product.name} (x${quantity}) - ${Store.formatNaira(
              lineSubtotal
            )}`
        )
        .join("\n");

      const deliveryText = summary.qualifiesFreeDelivery
        ? "FREE"
        : Store.formatNaira(summary.deliveryFee);

      const messageParts = [
        "Hello NovaTech, I would like to place an order:",
        "",
        "*Order Items:*",
        itemLines,
        "",
        `Subtotal: ${Store.formatNaira(summary.subtotal)}`,
        `Lagos Delivery: ${deliveryText}`,
        `*Grand Total: ${Store.formatNaira(summary.grandTotal)}*`,
        "",
        "*Customer Delivery Details:*",
        `Name: ${customer.fullName}`,
        `Phone: ${customer.phone}`,
        `Address: ${customer.address}`,
      ];

      if (customer.notes) {
        messageParts.push(`Notes: ${customer.notes}`);
      }

      const encodedMessage = encodeURIComponent(messageParts.join("\n"));
      const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMessage}`;

      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    });
  }

  // Receipt Modal close interactions
  if (receiptCloseBtn) {
    receiptCloseBtn.addEventListener("click", closeReceiptModal);
  }
  if (receiptDoneBtn) {
    receiptDoneBtn.addEventListener("click", closeReceiptModal);
  }
  if (receiptModal) {
    receiptModal.addEventListener("click", (event) => {
      if (event.target === receiptModal) {
        closeReceiptModal();
      }
    });
  }
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      receiptModal &&
      !receiptModal.classList.contains("is-hidden")
    ) {
      closeReceiptModal();
    }
  });

  renderCartPage();
});
