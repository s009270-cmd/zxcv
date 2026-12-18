/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/checkout.js
   หน้าที่: สคริปต์เฉพาะหน้าชำระเงินและยืนยันคำสั่งซื้อจำลอง (checkout.html)
   ========================================================================== */

(() => {
  const COUPON_STORAGE_KEY = 'saku_art_active_coupon_v1';

  const AVAILABLE_COUPONS = {
    SWEET10: {
      code: 'SWEET10',
      type: 'percent',
      value: 10,
      minSubtotal: 500
    },
    SAKU100: {
      code: 'SAKU100',
      type: 'fixed',
      value: 100,
      minSubtotal: 700
    },
    SWEETPAIR: {
      code: 'SWEETPAIR',
      type: 'percent',
      value: 15,
      minSubtotal: 1000
    },
    STREAMERPRO: {
      code: 'STREAMERPRO',
      type: 'fixed',
      value: 150,
      minSubtotal: 1500
    }
  };

  const DELIVERY_OPTIONS = {
    standard: {
      id: 'standard',
      label: 'Standard Delivery (จัดส่งไฟล์ดิจิทัล & การ์ดขอบคุณมาตรฐาน)',
      shortLabel: 'Standard',
      fee: 0
    },
    express: {
      id: 'express',
      label: 'Express Delivery (ลัดคิวเร่งด่วน & จัดส่งการ์ดที่ระลึกแบบด่วน)',
      shortLabel: 'Express',
      fee: 50
    }
  };

  /* ------------------------------------------------------------------------
     1. Utility & Calculation Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }

  function getActiveCouponCode() {
    return (localStorage.getItem(COUPON_STORAGE_KEY) || '').trim().toUpperCase();
  }

  function calculateDiscountAmount(subtotal, couponCode) {
    const coupon = AVAILABLE_COUPONS[couponCode];
    if (!coupon || subtotal < coupon.minSubtotal) {
      return { amount: 0, code: '' };
    }
    let amount =
      coupon.type === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : coupon.value;
    amount = Math.min(amount, subtotal);
    return { amount, code: coupon.code };
  }

  function getSelectedDelivery() {
    const checked = document.querySelector('input[name="deliveryMethod"]:checked');
    const key = checked ? checked.value : 'standard';
    return DELIVERY_OPTIONS[key] || DELIVERY_OPTIONS.standard;
  }

  function getSelectedPayment() {
    const checked = document.querySelector('input[name="paymentMethod"]:checked');
    return checked ? checked.value : 'Cash on Delivery';
  }

  function formatThaiDateTime(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return isoString;
    }
  }

  /* ------------------------------------------------------------------------
     2. Prefill Customer Info หากสมาชิกเข้าสู่ระบบอยู่
     ------------------------------------------------------------------------ */
  function prefillLoggedInUser() {
    const user = SakuCommon.getCurrentUser();
    if (!user) return;

    const nameInput = document.getElementById('customerFullName');
    const emailInput = document.getElementById('customerEmail');
    const phoneInput = document.getElementById('customerPhone');

    if (nameInput && !nameInput.value && user.name) {
      nameInput.value = user.name;
    }
    if (emailInput && !emailInput.value && user.email) {
      emailInput.value = user.email;
    }
    if (phoneInput && !phoneInput.value && user.phone) {
      phoneInput.value = user.phone;
    }
  }

  /* ------------------------------------------------------------------------
     3. Render Order Summary Sidebar
     ------------------------------------------------------------------------ */
  function renderCheckoutSummary() {
    const itemsListEl = document.getElementById('checkoutItemsList');
    const subtotalEl = document.getElementById('checkoutSubtotal');
    const couponLabelEl = document.getElementById('checkoutCouponLabel');
    const discountEl = document.getElementById('checkoutDiscount');
    const deliveryLabelEl = document.getElementById('checkoutDeliveryLabel');
    const shippingFeeEl = document.getElementById('checkoutShippingFee');
    const grandTotalEl = document.getElementById('checkoutGrandTotal');

    const cartItems = SakuCommon.getCart();
    const subtotal = SakuCommon.getCartSubtotal();
    const couponInfo = calculateDiscountAmount(subtotal, getActiveCouponCode());
    const delivery = getSelectedDelivery();
    const grandTotal = Math.max(0, subtotal - couponInfo.amount + delivery.fee);

    if (itemsListEl) {
      itemsListEl.innerHTML = cartItems
        .map((item) => {
          const qty = Math.max(1, Number(item.quantity) || 1);
          const lineTotal = (Number(item.price) || 0) * qty;
          return `
            <div class="checkout-item-row">
              <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="checkout-item-thumb">
              <div class="checkout-item-info">
                <div class="checkout-item-name">${escapeHtml(item.name)}</div>
                <div class="checkout-item-meta">จำนวน: ${qty} &times; ${SakuCommon.formatPrice(item.price)}</div>
              </div>
              <div class="checkout-item-price">${SakuCommon.formatPrice(lineTotal)}</div>
            </div>
          `;
        })
        .join('');
    }

    if (subtotalEl) subtotalEl.textContent = SakuCommon.formatPrice(subtotal);
    if (couponLabelEl) couponLabelEl.textContent = couponInfo.code || 'ไม่มี';
    if (discountEl) {
      discountEl.textContent =
        couponInfo.amount > 0 ? `-${SakuCommon.formatPrice(couponInfo.amount)}` : '-฿0';
    }
    if (deliveryLabelEl) deliveryLabelEl.textContent = delivery.shortLabel;
    if (shippingFeeEl) {
      shippingFeeEl.textContent =
        delivery.fee === 0 ? '฿0 (ฟรี)' : SakuCommon.formatPrice(delivery.fee);
    }
    if (grandTotalEl) grandTotalEl.textContent = SakuCommon.formatPrice(grandTotal);
  }

  /* ------------------------------------------------------------------------
     4. UI Interaction สำหรับตัวเลือก Delivery & Payment
     ------------------------------------------------------------------------ */
  function bindOptionCardInteractions() {
    // Delivery Radios
    const deliveryRadios = document.querySelectorAll('input[name="deliveryMethod"]');
    deliveryRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        deliveryRadios.forEach((r) => {
          const card = r.closest('.select-option-card');
          if (card) card.classList.toggle('active', r.checked);
        });
        renderCheckoutSummary();
      });
    });

    // Payment Radios
    const paymentRadios = document.querySelectorAll('input[name="paymentMethod"]');
    const codBox = document.getElementById('simDetailCod');
    const bankBox = document.getElementById('simDetailBank');
    const qrBox = document.getElementById('simDetailQr');

    paymentRadios.forEach((radio) => {
      radio.addEventListener('change', () => {
        paymentRadios.forEach((r) => {
          const card = r.closest('.select-option-card');
          if (card) card.classList.toggle('active', r.checked);
        });

        const val = radio.value;
        if (codBox) codBox.classList.toggle('hidden', val !== 'Cash on Delivery');
        if (bankBox) bankBox.classList.toggle('hidden', val !== 'Bank Transfer (จำลอง)');
        if (qrBox) qrBox.classList.toggle('hidden', val !== 'QR Payment (จำลอง)');
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Form Validation
     ------------------------------------------------------------------------ */
  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (input) {
      input.classList.toggle('is-invalid', Boolean(message));
    }
    if (errorEl) {
      errorEl.textContent = message || '';
    }
  }

  function validateCustomerForm() {
    let isValid = true;

    const fullName = (document.getElementById('customerFullName')?.value || '').trim();
    const phone = (document.getElementById('customerPhone')?.value || '').trim();
    const email = (document.getElementById('customerEmail')?.value || '').trim();
    const address = (document.getElementById('customerAddress')?.value || '').trim();
    const province = (document.getElementById('customerProvince')?.value || '').trim();
    const district = (document.getElementById('customerDistrict')?.value || '').trim();
    const postalCode = (document.getElementById('customerPostalCode')?.value || '').trim();

    if (fullName.length < 3) {
      setFieldError('customerFullName', 'errFullName', 'กรุณากรอกชื่อ-นามสกุลให้ครบถ้วน');
      isValid = false;
    } else {
      setFieldError('customerFullName', 'errFullName', '');
    }

    if (!/^0\d{8,9}$/.test(phone)) {
      setFieldError('customerPhone', 'errPhone', 'กรุณากรอกเบอร์โทรศัพท์ 9-10 หลักให้ถูกต้อง');
      isValid = false;
    } else {
      setFieldError('customerPhone', 'errPhone', '');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('customerEmail', 'errEmail', 'กรุณากรอกรูปแบบอีเมลให้ถูกต้อง');
      isValid = false;
    } else {
      setFieldError('customerEmail', 'errEmail', '');
    }

    if (address.length < 6) {
      setFieldError('customerAddress', 'errAddress', 'กรุณากรอกที่อยู่จัดส่งให้ชัดเจน');
      isValid = false;
    } else {
      setFieldError('customerAddress', 'errAddress', '');
    }

    if (!province) {
      setFieldError('customerProvince', 'errProvince', 'กรุณากรอกจังหวัด');
      isValid = false;
    } else {
      setFieldError('customerProvince', 'errProvince', '');
    }

    if (!district) {
      setFieldError('customerDistrict', 'errDistrict', 'กรุณากรอกอำเภอ / เขต');
      isValid = false;
    } else {
      setFieldError('customerDistrict', 'errDistrict', '');
    }

    if (!/^\d{5}$/.test(postalCode)) {
      setFieldError('customerPostalCode', 'errPostalCode', 'กรุณากรอกรหัสไปรษณีย์ 5 หลัก');
      isValid = false;
    } else {
      setFieldError('customerPostalCode', 'errPostalCode', '');
    }

    if (!isValid) {
      const firstInvalid = document.querySelector('.form-control.is-invalid');
      if (firstInvalid) firstInvalid.focus();
    }

    return isValid;
  }

  /* ------------------------------------------------------------------------
     6. สร้าง Order ID ไม่ซ้ำ, บันทึกคำสั่งซื้อ, ล้างตะกร้า และแสดงใบสรุปผล
     ------------------------------------------------------------------------ */
  function handleConfirmOrder(event) {
    event.preventDefault();

    const cartItems = SakuCommon.getCart();
    if (!cartItems || cartItems.length === 0) {
      SakuCommon.showToast('ไม่พบสินค้าในตะกร้า กรุณาเลือกสินค้าใหม่', 'error');
      window.location.href = 'products.html';
      return;
    }

    if (!validateCustomerForm()) {
      SakuCommon.showToast('กรุณากรอกข้อมูลลูกค้าให้ครบถ้วนและถูกต้อง', 'warning');
      return;
    }

    const subtotal = SakuCommon.getCartSubtotal();
    const couponInfo = calculateDiscountAmount(subtotal, getActiveCouponCode());
    const delivery = getSelectedDelivery();
    const paymentMethod = getSelectedPayment();
    const grandTotal = Math.max(0, subtotal - couponInfo.amount + delivery.fee);

    const customerData = {
      fullName: document.getElementById('customerFullName').value.trim(),
      phone: document.getElementById('customerPhone').value.trim(),
      email: document.getElementById('customerEmail').value.trim(),
      address: document.getElementById('customerAddress').value.trim(),
      province: document.getElementById('customerProvince').value.trim(),
      district: document.getElementById('customerDistrict').value.trim(),
      postalCode: document.getElementById('customerPostalCode').value.trim()
    };

    const currentUser = SakuCommon.getCurrentUser();

    // สร้างรหัสอ้างอิงเสริมเพื่อรับประกันความไม่ซ้ำกัน
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const createdOrder = SakuCommon.createDemoOrder({
      userEmail: currentUser ? currentUser.email : customerData.email,
      customer: customerData,
      items: cartItems,
      couponCode: couponInfo.code || null,
      subtotal: subtotal,
      discount: couponInfo.amount,
      deliveryMethod: delivery.label,
      shippingFee: delivery.fee,
      paymentMethod: paymentMethod,
      total: grandTotal
    });

    // อัปเดต Order ID ให้มีรหัสสุ่มต่อท้ายเพื่อความไม่ซ้ำกัน 100%
    const uniqueOrderId = `${createdOrder.orderId}-${randomSuffix}`;
    const allOrders = SakuCommon.getOrders();
    if (allOrders.length > 0 && allOrders[0].orderId === createdOrder.orderId) {
      allOrders[0].orderId = uniqueOrderId;
      localStorage.setItem('saku_art_orders_v1', JSON.stringify(allOrders));
      createdOrder.orderId = uniqueOrderId;
    }

    // ล้างตะกร้าสินค้าและโค้ดส่วนลดหลังยืนยันคำสั่งซื้อสำเร็จ
    SakuCommon.clearCart();
    localStorage.removeItem(COUPON_STORAGE_KEY);

    renderOrderSuccessScreen(createdOrder);
    SakuCommon.showToast(`ยืนยันคำสั่งซื้อ ${createdOrder.orderId} สำเร็จ!`, 'success');
  }

  function renderOrderSuccessScreen(order) {
    const workspace = document.getElementById('checkoutWorkspace');
    const successSection = document.getElementById('orderSuccessSection');

    // อัปเดต Checkout Progress Stepper เป็นขั้นที่ 3
    const stepCheckout = document.getElementById('stepCheckout');
    const lineTwo = document.getElementById('lineTwo');
    const stepComplete = document.getElementById('stepComplete');

    if (stepCheckout) {
      stepCheckout.classList.remove('active');
      stepCheckout.classList.add('completed');
      const circle = stepCheckout.querySelector('.step-circle');
      if (circle) circle.textContent = '✓';
    }
    if (lineTwo) lineTwo.classList.add('completed');
    if (stepComplete) stepComplete.classList.add('active', 'completed');

    if (workspace) workspace.classList.add('hidden');
    if (successSection) successSection.classList.remove('hidden');

    // เติมรายละเอียดลงในใบสรุปคำสั่งซื้อสำเร็จ
    const orderIdEl = document.getElementById('receiptOrderId');
    const orderDateEl = document.getElementById('receiptOrderDate');
    const deliveryEl = document.getElementById('receiptDeliveryMethod');
    const paymentEl = document.getElementById('receiptPaymentMethod');
    const customerInfoEl = document.getElementById('receiptCustomerInfo');
    const itemsListEl = document.getElementById('receiptItemsList');
    const subtotalEl = document.getElementById('receiptSubtotal');
    const discountEl = document.getElementById('receiptDiscount');
    const shippingEl = document.getElementById('receiptShipping');
    const grandTotalEl = document.getElementById('receiptGrandTotal');

    if (orderIdEl) orderIdEl.textContent = order.orderId;
    if (orderDateEl) orderDateEl.textContent = formatThaiDateTime(order.createdAt);
    if (deliveryEl) deliveryEl.textContent = order.deliveryMethod;
    if (paymentEl) paymentEl.textContent = order.paymentMethod;

    if (customerInfoEl && order.customer) {
      const c = order.customer;
      customerInfoEl.innerHTML = `
        <strong>${escapeHtml(c.fullName)}</strong> &bull; โทร: ${escapeHtml(c.phone)} &bull; อีเมล: ${escapeHtml(c.email)}<br>
        ที่อยู่: ${escapeHtml(c.address)} อำเภอ/เขต ${escapeHtml(c.district)} จังหวัด${escapeHtml(c.province)} ${escapeHtml(c.postalCode)}
      `;
    }

    if (itemsListEl && Array.isArray(order.items)) {
      itemsListEl.innerHTML = order.items
        .map((item) => {
          const lineTotal = (Number(item.price) || 0) * (Number(item.quantity) || 1);
          return `
            <div class="receipt-item-line">
              <span>${escapeHtml(item.name)} &times; ${item.quantity}</span>
              <strong>${SakuCommon.formatPrice(lineTotal)}</strong>
            </div>
          `;
        })
        .join('');
    }

    if (subtotalEl) subtotalEl.textContent = SakuCommon.formatPrice(order.subtotal);
    if (discountEl) {
      discountEl.textContent =
        order.discount > 0 ? `-${SakuCommon.formatPrice(order.discount)}` : '-฿0';
    }
    if (shippingEl) {
      shippingEl.textContent =
        order.shippingFee === 0 ? '฿0 (ฟรี)' : SakuCommon.formatPrice(order.shippingFee);
    }
    if (grandTotalEl) grandTotalEl.textContent = SakuCommon.formatPrice(order.total);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------------------
     7. Header Quick Search Bar
     ------------------------------------------------------------------------ */
  function initHeaderSearch() {
    const searchToggle = document.getElementById('headerSearchToggle');
    const searchBar = document.getElementById('headerSearchBar');
    const searchForm = document.getElementById('headerSearchForm');
    const searchInput = document.getElementById('headerSearchInput');

    if (searchToggle && searchBar) {
      searchToggle.addEventListener('click', () => {
        const isOpen = searchBar.classList.toggle('open');
        searchToggle.classList.toggle('active', isOpen);
        if (isOpen && searchInput) searchInput.focus();
      });
    }

    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = searchInput.value.trim();
        window.location.href = keyword
          ? `products.html?search=${encodeURIComponent(keyword)}`
          : 'products.html';
      });
    }
  }

  /* ------------------------------------------------------------------------
     Initialize Checkout Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initHeaderSearch();

    const cartItems = SakuCommon.getCart();
    const emptyGuard = document.getElementById('emptyCheckoutGuard');
    const workspace = document.getElementById('checkoutWorkspace');

    // ตรวจสอบว่ามีสินค้าในตะกร้าก่อนเข้าหน้านี้
    if (!cartItems || cartItems.length === 0) {
      if (workspace) workspace.classList.add('hidden');
      if (emptyGuard) emptyGuard.classList.remove('hidden');
      return;
    }

    if (emptyGuard) emptyGuard.classList.add('hidden');
    if (workspace) workspace.classList.remove('hidden');

    prefillLoggedInUser();
    bindOptionCardInteractions();
    renderCheckoutSummary();

    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', handleConfirmOrder);
    }
  });
})();