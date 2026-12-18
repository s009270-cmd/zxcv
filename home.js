/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/home.js
   หน้าที่: สคริปต์เฉพาะหน้าแรก (index.html) แสดงสินค้า Best Seller, โปรโมชั่น, ค้นหา, Newsletter
   ========================================================================== */

(() => {
  /* ------------------------------------------------------------------------
     1. Header Search Bar Interaction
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
        if (isOpen && searchInput) {
          searchInput.focus();
        }
      });
    }

    if (searchForm && searchInput) {
      searchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const keyword = searchInput.value.trim();
        if (keyword) {
          window.location.href = `products.html?search=${encodeURIComponent(keyword)}`;
        } else {
          window.location.href = 'products.html';
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Render Best Seller Products (8 รายการจาก PRODUCTS_DATA)
     ------------------------------------------------------------------------ */
  function renderBestSellers() {
    const grid = document.getElementById('bestSellerGrid');
    if (!grid) return;

    if (typeof PRODUCTS_DATA === 'undefined' || !Array.isArray(PRODUCTS_DATA)) {
      grid.innerHTML = '<p class="text-center">ไม่พบข้อมูลรายการสินค้าในระบบ</p>';
      return;
    }

    // แสดงสินค้าอย่างน้อย 8 รายการ (ทั้งหมด 8 รายการหลักของร้าน)
    const items = PRODUCTS_DATA.slice(0, 8);

    grid.innerHTML = items
      .map((product) => {
        const detailUrl = `product-detail.html?id=${encodeURIComponent(product.id)}`;
        const oldPriceHtml = product.originalPrice
          ? `<span class="product-price-old">${SakuCommon.formatPrice(product.originalPrice)}</span>`
          : '';

        return `
          <article class="product-card">
            <a href="${detailUrl}" class="product-card-media" aria-label="ดูรายละเอียด ${product.name}">
              <img src="${product.image}" alt="${product.name}" loading="lazy">
              ${product.badge ? `<span class="product-card-badge">${product.badge}</span>` : ''}
            </a>
            <div class="product-card-body">
              <span class="product-card-category">${product.categoryName} &bull; ${product.code}</span>
              <h3 class="product-card-title">
                <a href="${detailUrl}">${product.name}</a>
              </h3>
              <p class="product-card-meta">ระยะเวลาส่งงาน: ${product.turnaround}</p>
              <div class="product-card-footer">
                <div class="product-price-wrap">
                  ${oldPriceHtml}
                  <span class="product-price-current">${SakuCommon.formatPrice(product.price)}</span>
                </div>
                <button
                  type="button"
                  class="btn btn-primary btn-sm js-add-to-cart"
                  data-product-id="${product.id}"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    // ผูก Event กับปุ่ม Add to Cart
    grid.addEventListener('click', (event) => {
      const btn = event.target.closest('.js-add-to-cart');
      if (!btn) return;
      const productId = btn.getAttribute('data-product-id');
      if (productId) {
        SakuCommon.addToCart(productId, 1);
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Render Promotions Section
     ------------------------------------------------------------------------ */
  function renderPromotions() {
    const promoGrid = document.getElementById('promotionGrid');
    if (!promoGrid || typeof PROMOTIONS_DATA === 'undefined') return;

    promoGrid.innerHTML = PROMOTIONS_DATA.map((promo) => {
      return `
        <article class="promo-card">
          <div class="promo-card-img">
            <img src="${promo.image}" alt="${promo.title}" loading="lazy">
          </div>
          <div class="promo-card-body">
            <span class="promo-code-pill">โค้ดส่วนลด: ${promo.code}</span>
            <h3 class="promo-title">${promo.title}</h3>
            <p class="promo-desc">${promo.desc}</p>
            <button
              type="button"
              class="btn btn-outline btn-sm js-copy-promo"
              data-promo-code="${promo.code}"
            >
              คัดลอกโค้ด ${promo.code}
            </button>
          </div>
        </article>
      `;
    }).join('');

    promoGrid.addEventListener('click', (event) => {
      const copyBtn = event.target.closest('.js-copy-promo');
      if (!copyBtn) return;
      const code = copyBtn.getAttribute('data-promo-code');
      if (!code) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      SakuCommon.showToast(`คัดลอกโค้ดส่วนลด "${code}" เรียบร้อยแล้ว!`, 'success');
    });
  }

  /* ------------------------------------------------------------------------
     4. Newsletter Subscription Simulation
     ------------------------------------------------------------------------ */
  function initNewsletter() {
    const form = document.getElementById('newsletterForm');
    const emailInput = document.getElementById('newsletterEmail');
    const feedback = document.getElementById('newsletterFeedback');

    if (!form || !emailInput) return;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = emailInput.value.trim();

      if (!email || !email.includes('@')) {
        SakuCommon.showToast('กรุณากรอกอีเมลให้ถูกต้อง', 'warning');
        return;
      }

      if (feedback) {
        feedback.textContent = `ขอบคุณคุณ ${email} ที่สมัครรับข่าวสารและโปรโมชั่นจากร้าน “สาคู ไม่ใช่ผลไม้” (จำลองสำเร็จ)`;
        feedback.classList.add('subscribed');
      }

      SakuCommon.showToast('สมัครรับข่าวสารเรียบร้อยแล้ว!', 'success');
      emailInput.value = '';
    });
  }

  /* ------------------------------------------------------------------------
     Initialize Home Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initHeaderSearch();
    renderBestSellers();
    renderPromotions();
    initNewsletter();
  });
})();