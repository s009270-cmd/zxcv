/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/cart.js
   หน้าที่: สคริปต์เฉพาะหน้าตะกร้าสินค้า (cart.html) จัดการจำนวน, ลบสินค้า, Coupon, Summary
   ========================================================================== */

(() => {
  const COUPON_STORAGE_KEY = 'saku_art_active_coupon_v1';

  // กติกา Coupon Code ที่รองรับและเงื่อนไขชัดเจน
  const AVAILABLE_COUPONS = {
    SWEET10: {
      code: 'SWEET10',
      type: 'percent',
      value: 10,
      minSubtotal: 500,
      description: 'ส่วนลด 10% (เมื่อยอดรวมขั้นต่ำ ฿500)'
    },
    SAKU100: {
      code: 'SAKU100',
      type: 'fixed',
      value: 100,
      minSubtotal: 700,
      description: 'ส่วนลด ฿100 (เมื่อยอดรวมขั้นต่ำ ฿700)'
    },
    SWEETPAIR: {
      code: 'SWEETPAIR',
      type: 'percent',
      value: 15,
      minSubtotal: 1000,
      description: 'ส่วนลดแพ็กคู่ 15% (เมื่อยอดรวมขั้นต่ำ ฿1,000)'
    },
    STREAMERPRO: {
      code: 'STREAMERPRO',
      type: 'fixed',
      value: 150,
      minSubtotal: 1500,
      description: 'ส่วนลดสตรีมเมอร์ ฿150 (เมื่อยอดรวมขั้นต่ำ ฿1,500)'
    }
  };

  /* ------------------------------------------------------------------------
     1. จัดการ Coupon Code ใน localStorage (เพื่อเชื่อมโยงไปหน้า checkout.html)
     ------------------------------------------------------------------------ */
  function getSavedCouponCode() {
    return (localStorage.getItem(COUPON_STORAGE_KEY) || '').trim().toUpperCase();
  }

  function saveCouponCode(code) {
    if (code) {
      localStorage.setItem(COUPON_STORAGE_KEY, code.toUpperCase());
    } else {
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  }

  function calculateDiscount(subtotal, couponCode) {
    if (!couponCode || !AVAILABLE_COUPONS[couponCode]) {
      return { discountAmount: 0, coupon: null, isValidForSubtotal: false };
    }

    const coupon = AVAILABLE_COUPONS[couponCode];
    if (subtotal < coupon.minSubtotal) {
      return { discountAmount: 0, coupon, isValidForSubtotal: false };
    }

    let discountAmount = 0;
    if (coupon.type === 'percent') {
      discountAmount = Math.round((subtotal * coupon.value) / 100);
    } else if (coupon.type === 'fixed') {
      discountAmount = coupon.value;
    }

    discountAmount = Math.min(discountAmount, subtotal);
    return { discountAmount, coupon, isValidForSubtotal: true };
  }

  /* ------------------------------------------------------------------------
     2. Escape HTML เพื่อความปลอดภัยในการแสดงข้อความ Note จากผู้ใช้
     ------------------------------------------------------------------------ */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }

  /* ------------------------------------------------------------------------
     3. Render ตารางสินค้าและ Order Summary
     ------------------------------------------------------------------------ */
  function renderCartPage() {
    const emptyState = document.getElementById('emptyCartState');
    const workspace = document.getElementById('activeCartWorkspace');
    const tableBody = document.getElementById('cartTableBody');
    const totalItemsCountEl = document.getElementById('cartTotalItemsCount');

    const cartItems = SakuCommon.getCart();
    SakuCommon.updateCartBadge();

    if (!cartItems || cartItems.length === 0) {
      if (workspace) workspace.classList.add('hidden');
      if (emptyState) emptyState.classList.remove('hidden');
      saveCouponCode('');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');
    if (workspace) workspace.classList.remove('hidden');

    if (totalItemsCountEl) {
      totalItemsCountEl.textContent = SakuCommon.getCartCount();
    }

    if (tableBody) {
      tableBody.innerHTML = cartItems
        .map((item) => {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const unitPrice = Number(item.price) || 0;
          const lineTotal = unitPrice * qty;
          const detailUrl = `product-detail.html?id=${encodeURIComponent(item.productId)}`;
          const noteHtml = item.note
            ? `<span class="cart-product-note">บรีฟ: ${escapeHtml(item.note)}</span>`
            : '';

          return `
            <tr data-cart-item-id="${escapeHtml(item.cartItemId)}">
              <td>
                <div class="cart-product-cell">
                  <a href="${detailUrl}" class="cart-product-thumb" aria-label="ดูรายละเอียด ${escapeHtml(item.name)}">
                    <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
                  </a>
                  <div class="cart-product-info">
                    <span class="cart-product-cat">${escapeHtml(item.categoryName || 'งานวาด')}</span>
                    <a href="${detailUrl}" class="cart-product-name">${escapeHtml(item.name)}</a>
                    ${noteHtml}
                  </div>
                </div>
              </td>

              <td class="text-right" data-label="ราคาต่อหน่วย">
                <span class="cart-unit-price">${SakuCommon.formatPrice(unitPrice)}</span>
              </td>

              <td class="text-center" data-label="จำนวน">
                <div class="cart-qty-stepper" role="group" aria-label="ปรับจำนวน ${escapeHtml(item.name)}">
                  <button
                    type="button"
                    class="cart-qty-btn js-qty-dec"
                    data-cart-item-id="${escapeHtml(item.cartItemId)}"
                    ${qty <= 1 ? 'disabled' : ''}
                    aria-label="ลดจำนวน"
                  >&minus;</button>
                  <span class="cart-qty-value">${qty}</span>
                  <button
                    type="button"
                    class="cart-qty-btn js-qty-inc"
                    data-cart-item-id="${escapeHtml(item.cartItemId)}"
                    aria-label="เพิ่มจำนวน"
                  >+</button>
                </div>
              </td>

              <td class="text-right" data-label="ราคารวม">
                <span class="cart-line-total">${SakuCommon.formatPrice(lineTotal)}</span>
              </td>

              <td class="text-center" data-label="ลบรายการ">
                <button
                  type="button"
                  class="cart-remove-btn js-remove-item"
                  data-cart-item-id="${escapeHtml(item.cartItemId)}"
                  title="ลบรายการนี้"
                  aria-label="ลบ ${escapeHtml(item.name)} ออกจากตะกร้า"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                    <path d="M10 11v6"></path>
                    <path d="M14 11v6"></path>
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                  </svg>
                </button>
              </td>
            </tr>
          `;
        })
        .join('');
    }

    updateSummaryDisplay();
  }

  /* ------------------------------------------------------------------------
     4. คำนวณและอัปเดตตัวเลขใน Order Summary + Coupon UI
     ------------------------------------------------------------------------ */
  function updateSummaryDisplay() {
    const subtotalEl = document.getElementById('summarySubtotal');
    const discountEl = document.getElementById('summaryDiscount');
    const shippingEl = document.getElementById('summaryShipping');
    const grandTotalEl = document.getElementById('summaryGrandTotal');

    const appliedBox = document.getElementById('appliedCouponBox');
    const appliedNameEl = document.getElementById('appliedCouponName');
    const appliedDescEl = document.getElementById('appliedCouponDesc');
    const couponInput = document.getElementById('couponCodeInput');

    const subtotal = SakuCommon.getCartSubtotal();
    const shippingFee = 0; // งานวาดดิจิทัลจัดส่งทางออนไลน์ฟรี
    let activeCode = getSavedCouponCode();

    const { discountAmount, coupon, isValidForSubtotal } = calculateDiscount(
      subtotal,
      activeCode
    );

    // กรณียอดลดลงจนต่ำกว่าขั้นต่ำของคูปองที่เคยใส่ไว้
    if (coupon && !isValidForSubtotal) {
      saveCouponCode('');
      activeCode = '';
      if (couponInput) couponInput.value = '';
      SakuCommon.showToast(
        `ยกเลิกโค้ด ${coupon.code} อัตโนมัติ เนื่องจากยอดสั่งซื้อต่ำกว่า ${SakuCommon.formatPrice(coupon.minSubtotal)}`,
        'warning'
      );
    }

    if (appliedBox) {
      if (coupon && isValidForSubtotal) {
        appliedBox.classList.remove('hidden');
        if (appliedNameEl) appliedNameEl.textContent = coupon.code;
        if (appliedDescEl) appliedDescEl.textContent = coupon.description;
      } else {
        appliedBox.classList.add('hidden');
      }
    }

    const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);

    if (subtotalEl) subtotalEl.textContent = SakuCommon.formatPrice(subtotal);
    if (discountEl) {
      discountEl.textContent =
        discountAmount > 0 ? `-${SakuCommon.formatPrice(discountAmount)}` : '-฿0';
    }
    if (shippingEl) shippingEl.textContent = '฿0 (ฟรี)';
    if (grandTotalEl) grandTotalEl.textContent = SakuCommon.formatPrice(grandTotal);
  }

  /* ------------------------------------------------------------------------
     5. ผูก Event Listeners ของหน้า Cart
     ------------------------------------------------------------------------ */
  function bindCartEvents() {
    const tableBody = document.getElementById('cartTableBody');
    const clearAllBtn = document.getElementById('clearAllCartBtn');
    const couponForm = document.getElementById('couponForm');
    const couponInput = document.getElementById('couponCodeInput');
    const removeCouponBtn = document.getElementById('removeCouponBtn');

    // ปุ่มเพิ่มจำนวน, ลดจำนวน และลบสินค้าในตาราง
    if (tableBody) {
      tableBody.addEventListener('click', (event) => {
        const incBtn = event.target.closest('.js-qty-inc');
        if (incBtn) {
          const itemId = incBtn.getAttribute('data-cart-item-id');
          const cart = SakuCommon.getCart();
          const target = cart.find((i) => i.cartItemId === itemId);
          if (target) {
            const nextQty = Math.min(99, (Number(target.quantity) || 1) + 1);
            SakuCommon.updateCartItemQuantity(itemId, nextQty);
            renderCartPage();
          }
          return;
        }

        const decBtn = event.target.closest('.js-qty-dec');
        if (decBtn) {
          const itemId = decBtn.getAttribute('data-cart-item-id');
          const cart = SakuCommon.getCart();
          const target = cart.find((i) => i.cartItemId === itemId);
          if (target) {
            const currentQty = Number(target.quantity) || 1;
            if (currentQty <= 1) {
              SakuCommon.showToast('จำนวนสินค้าขั้นต่ำคือ 1 รายการ', 'warning');
              return;
            }
            SakuCommon.updateCartItemQuantity(itemId, currentQty - 1);
            renderCartPage();
          }
          return;
        }

        const removeBtn = event.target.closest('.js-remove-item');
        if (removeBtn) {
          const itemId = removeBtn.getAttribute('data-cart-item-id');
          if (itemId) {
            SakuCommon.removeFromCart(itemId);
            renderCartPage();
          }
        }
      });
    }

    // ปุ่มล้างตะกร้าทั้งหมด
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', () => {
        SakuCommon.clearCart();
        saveCouponCode('');
        SakuCommon.showToast('ล้างรายการในตะกร้าทั้งหมดแล้ว', 'warning');
        renderCartPage();
      });
    }

    // ฟอร์ม Apply Coupon
    if (couponForm && couponInput) {
      const existingCode = getSavedCouponCode();
      if (existingCode) {
        couponInput.value = existingCode;
      }

      couponForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const code = couponInput.value.trim().toUpperCase();

        if (!code) {
          SakuCommon.showToast('กรุณากรอกรหัสส่วนลดก่อนกดใช้งาน', 'warning');
          couponInput.focus();
          return;
        }

        const coupon = AVAILABLE_COUPONS[code];
        if (!coupon) {
          SakuCommon.showToast(
            `ไม่พบรหัสส่วนลด "${code}" (ลองใช้โค้ด SWEET10)`,
            'error'
          );
          return;
        }

        const subtotal = SakuCommon.getCartSubtotal();
        if (subtotal < coupon.minSubtotal) {
          SakuCommon.showToast(
            `โค้ด ${coupon.code} ใช้ได้เมื่อมียอดสั่งซื้อครบ ${SakuCommon.formatPrice(coupon.minSubtotal)} ขึ้นไป`,
            'warning'
          );
          return;
        }

        saveCouponCode(coupon.code);
        updateSummaryDisplay();
        SakuCommon.showToast(`ใช้โค้ดส่วนลด ${coupon.code} สำเร็จ!`, 'success');
      });
    }

    // ปุ่มยกเลิกคูปอง
    if (removeCouponBtn) {
      removeCouponBtn.addEventListener('click', () => {
        saveCouponCode('');
        if (couponInput) couponInput.value = '';
        updateSummaryDisplay();
        SakuCommon.showToast('ยกเลิกการใช้โค้ดส่วนลดแล้ว', 'default');
      });
    }

    // Header Quick Search Bar
    const headerSearchToggle = document.getElementById('headerSearchToggle');
    const headerSearchBar = document.getElementById('headerSearchBar');
    const headerSearchForm = document.getElementById('headerSearchForm');
    const headerSearchInput = document.getElementById('headerSearchInput');

    if (headerSearchToggle && headerSearchBar) {
      headerSearchToggle.addEventListener('click', () => {
        const isOpen = searchBarToggleHelper(headerSearchBar, headerSearchToggle);
        if (isOpen && headerSearchInput) {
          headerSearchInput.focus();
        }
      });
    }

    if (headerSearchForm && headerSearchInput) {
      headerSearchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = headerSearchInput.value.trim();
        window.location.href = keyword
          ? `products.html?search=${encodeURIComponent(keyword)}`
          : 'products.html';
      });
    }
  }

  function searchBarToggleHelper(barEl, btnEl) {
    const isOpen = barEl.classList.toggle('open');
    btnEl.classList.toggle('active', isOpen);
    return isOpen;
  }

  /* ------------------------------------------------------------------------
     Initialize Cart Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    bindCartEvents();
    renderCartPage();
  });
})();