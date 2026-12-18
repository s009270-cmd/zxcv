/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/common.js
   หน้าที่: ฟังก์ชันส่วนกลาง localStorage (ตะกร้า, สมาชิก, คำสั่งซื้อ), Navigation, Toast
   ========================================================================== */

const SakuCommon = (() => {
  const STORAGE_KEYS = {
    CART: 'saku_art_cart_v1',
    USER: 'saku_art_user_v1',
    ORDERS: 'saku_art_orders_v1'
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */
  function formatPrice(amount) {
    const num = Number(amount) || 0;
    return '฿' + num.toLocaleString('th-TH');
  }

  function safeParseJSON(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn('JSON Parse Error:', error);
      return fallback;
    }
  }

  function getProductById(productId) {
    if (typeof PRODUCTS_DATA === 'undefined' || !Array.isArray(PRODUCTS_DATA)) {
      return null;
    }
    return PRODUCTS_DATA.find((item) => item.id === productId) || null;
  }

  /* ------------------------------------------------------------------------
     Toast Notification System
     ------------------------------------------------------------------------ */
  function showToast(message, type = 'default') {
    let container = document.getElementById('sakuToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'sakuToastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icons = {
      default: '🍓',
      success: '✨',
      warning: '🧁',
      error: '⚠️'
    };

    const toast = document.createElement('div');
    toast.className = `toast-item ${type}`;
    toast.innerHTML = `
      <span>${icons[type] || icons.default}</span>
      <span>${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(30px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 250);
    }, 3000);
  }

  /* ------------------------------------------------------------------------
     Cart Management (localStorage)
     ------------------------------------------------------------------------ */
  function getCart() {
    return safeParseJSON(localStorage.getItem(STORAGE_KEYS.CART), []);
  }

  function saveCart(cartItems) {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cartItems));
    updateCartBadge();
  }

  function addToCart(productId, quantity = 1, customNote = '') {
    const product = getProductById(productId);
    if (!product) {
      showToast('ไม่พบข้อมูลสินค้าที่เลือก', 'error');
      return false;
    }

    const cart = getCart();
    const existingIndex = cart.findIndex(
      (item) => item.productId === productId && (item.note || '') === (customNote || '')
    );

    if (existingIndex > -1) {
      cart[existingIndex].quantity += Number(quantity) || 1;
    } else {
      cart.push({
        cartItemId: 'ci_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        productId: product.id,
        name: product.name,
        categoryName: product.categoryName,
        price: product.price,
        image: product.image,
        quantity: Number(quantity) || 1,
        note: customNote || ''
      });
    }

    saveCart(cart);
    showToast(`เพิ่ม "${product.name}" ลงตะกร้าแล้ว`, 'success');
    return true;
  }

  function updateCartItemQuantity(cartItemId, newQuantity) {
    const cart = getCart();
    const index = cart.findIndex((item) => item.cartItemId === cartItemId);
    if (index === -1) return;

    if (newQuantity <= 0) {
      cart.splice(index, 1);
    } else {
      cart[index].quantity = Number(newQuantity);
    }
    saveCart(cart);
  }

  function removeFromCart(cartItemId) {
    const cart = getCart().filter((item) => item.cartItemId !== cartItemId);
    saveCart(cart);
    showToast('ลบรายการออกจากตะกร้าแล้ว', 'warning');
  }

  function clearCart() {
    localStorage.removeItem(STORAGE_KEYS.CART);
    updateCartBadge();
  }

  function getCartCount() {
    return getCart().reduce((total, item) => total + (Number(item.quantity) || 0), 0);
  }

  function getCartSubtotal() {
    return getCart().reduce(
      (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
      0
    );
  }

  function updateCartBadge() {
    const badges = document.querySelectorAll('#cartBadge, .js-cart-badge');
    const count = getCartCount();
    badges.forEach((badge) => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  /* ------------------------------------------------------------------------
     Demo Authentication Management (localStorage)
     ------------------------------------------------------------------------ */
  function getCurrentUser() {
    return safeParseJSON(localStorage.getItem(STORAGE_KEYS.USER), null);
  }

  function setCurrentUser(userObj) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userObj));
    updateAuthNav();
  }

  function logoutUser() {
    localStorage.removeItem(STORAGE_KEYS.USER);
    updateAuthNav();
    showToast('ออกจากระบบเรียบร้อยแล้ว', 'default');
  }

  function updateAuthNav() {
    const authSlot = document.getElementById('authNavSlot');
    if (!authSlot) return;

    const user = getCurrentUser();
    if (user && user.name) {
      authSlot.innerHTML = `
        <a href="orders.html" class="user-pill" title="ดูประวัติคำสั่งซื้อ">
          <span>🧁</span>
          <span>${user.name}</span>
        </a>
      `;
    } else {
      authSlot.innerHTML = `
        <a href="auth.html" class="btn btn-outline btn-sm">เข้าสู่ระบบ</a>
      `;
    }
  }

  /* ------------------------------------------------------------------------
     Demo Orders Management (localStorage)
     ------------------------------------------------------------------------ */
  function getOrders() {
    return safeParseJSON(localStorage.getItem(STORAGE_KEYS.ORDERS), []);
  }

  function createDemoOrder(orderPayload) {
    const orders = getOrders();
    const newOrder = {
      orderId: 'SAKU-' + Date.now().toString().slice(-6),
      createdAt: new Date().toISOString(),
      status: 'กำลังดำเนินการร่างภาพ',
      isDemo: true,
      ...orderPayload
    };
    orders.unshift(newOrder);
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
    return newOrder;
  }

  /* ------------------------------------------------------------------------
     Header Navigation & Active Link Setup
     ------------------------------------------------------------------------ */
  function initHeaderBehavior() {
    const header = document.getElementById('siteHeader');
    const menuToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.getElementById('mainNav');

    // Sticky Header Shadow on Scroll
    if (header) {
      window.addEventListener('scroll', () => {
        if (window.scrollY > 12) {
          header.classList.add('scrolled');
        } else {
          header.classList.remove('scrolled');
        }
      });
    }

    // Mobile Hamburger Toggle
    if (menuToggle && mainNav) {
      menuToggle.addEventListener('click', () => {
        mainNav.classList.toggle('open');
      });

      document.addEventListener('click', (event) => {
        if (!mainNav.contains(event.target) && !menuToggle.contains(event.target)) {
          mainNav.classList.remove('open');
        }
      });
    }

    // Highlight Active Navigation Link
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    const navLinks = document.querySelectorAll('.main-nav .nav-link');
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      if (href === currentPath) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Initialize All Common Modules
     ------------------------------------------------------------------------ */
  function init() {
    initHeaderBehavior();
    updateCartBadge();
    updateAuthNav();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    formatPrice,
    getProductById,
    showToast,
    getCart,
    addToCart,
    updateCartItemQuantity,
    removeFromCart,
    clearCart,
    getCartCount,
    getCartSubtotal,
    updateCartBadge,
    getCurrentUser,
    setCurrentUser,
    logoutUser,
    updateAuthNav,
    getOrders,
    createDemoOrder
  };
})();