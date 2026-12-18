/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/product-detail.js
   หน้าที่: สคริปต์เฉพาะหน้ารายละเอียดสินค้า (product-detail.html)
   ========================================================================== */

(() => {
  let activeProduct = null;
  let selectedQuantity = 1;

  /* ------------------------------------------------------------------------
     1. ค้นหาสินค้าจาก URL Query Parameter (?id=...)
     ------------------------------------------------------------------------ */
  function resolveProductFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const productId = (params.get('id') || '').trim();

    if (!productId) {
      return null;
    }

    // ค้นหาจาก id หลัก หรือ code สินค้าใน PRODUCTS_DATA
    let found = SakuCommon.getProductById(productId);
    if (!found && typeof PRODUCTS_DATA !== 'undefined' && Array.isArray(PRODUCTS_DATA)) {
      found =
        PRODUCTS_DATA.find(
          (item) => item.code.toLowerCase() === productId.toLowerCase()
        ) || null;
    }

    return found;
  }

  /* ------------------------------------------------------------------------
     2. แสดงหน้าแจ้งเตือนเมื่อไม่พบสินค้า
     ------------------------------------------------------------------------ */
  function showNotFoundState() {
    const notFoundSection = document.getElementById('productNotFoundSection');
    const detailWrapper = document.getElementById('productDetailWrapper');
    const breadcrumbName = document.getElementById('breadcrumbProductName');

    if (detailWrapper) detailWrapper.classList.add('hidden');
    if (notFoundSection) notFoundSection.classList.remove('hidden');
    if (breadcrumbName) breadcrumbName.textContent = 'ไม่พบสินค้า';
    document.title = 'ไม่พบสินค้า — สาคู ไม่ใช่ผลไม้';
  }

  /* ------------------------------------------------------------------------
     3. Render ข้อมูลสินค้าและแกลเลอรีภาพ
     ------------------------------------------------------------------------ */
  function renderProductDetail(product) {
    document.title = `${product.name} — สาคู ไม่ใช่ผลไม้`;

    const breadcrumbName = document.getElementById('breadcrumbProductName');
    const mainImage = document.getElementById('mainProductImage');
    const badgeEl = document.getElementById('productDetailBadge');
    const thumbsContainer = document.getElementById('productThumbnails');
    const categoryTag = document.getElementById('productCategoryTag');
    const codeLabel = document.getElementById('productCodeLabel');
    const titleEl = document.getElementById('productDetailTitle');
    const priceEl = document.getElementById('productDetailPrice');
    const oldPriceEl = document.getElementById('productDetailOldPrice');
    const saveTagEl = document.getElementById('productSaveTag');
    const turnaroundEl = document.getElementById('productTurnaround');
    const shortSummaryEl = document.getElementById('productShortSummary');
    const resolutionEl = document.getElementById('productResolution');
    const fullDescEl = document.getElementById('productFullDescription');
    const includesListEl = document.getElementById('productIncludesList');

    if (breadcrumbName) breadcrumbName.textContent = product.name;
    if (categoryTag) categoryTag.textContent = product.categoryName;
    if (codeLabel) codeLabel.textContent = `รหัสสินค้า: ${product.code}`;
    if (titleEl) titleEl.textContent = product.name;
    if (priceEl) priceEl.textContent = SakuCommon.formatPrice(product.price);

    if (product.originalPrice && product.originalPrice > product.price) {
      const savedAmount = product.originalPrice - product.price;
      if (oldPriceEl) {
        oldPriceEl.textContent = SakuCommon.formatPrice(product.originalPrice);
        oldPriceEl.classList.remove('hidden');
      }
      if (saveTagEl) {
        saveTagEl.textContent = `ประหยัด ${SakuCommon.formatPrice(savedAmount)}`;
        saveTagEl.classList.remove('hidden');
      }
    }

    if (badgeEl) {
      if (product.badge) {
        badgeEl.textContent = product.badge;
        badgeEl.classList.remove('hidden');
      } else {
        badgeEl.classList.add('hidden');
      }
    }

    if (turnaroundEl) {
      turnaroundEl.textContent = `ระยะเวลาส่งงาน: ${product.turnaround}`;
    }

    if (shortSummaryEl) {
      shortSummaryEl.textContent = product.shortDesc;
    }

    if (resolutionEl) {
      resolutionEl.textContent = product.resolution;
    }

    if (fullDescEl) {
      fullDescEl.textContent = product.description;
    }

    if (includesListEl && Array.isArray(product.includes)) {
      includesListEl.innerHTML = product.includes
        .map((item) => `<li>${item}</li>`)
        .join('');
    }

    // Gallery Images
    const images =
      Array.isArray(product.gallery) && product.gallery.length > 0
        ? product.gallery
        : [product.image];

    if (mainImage) {
      mainImage.src = images[0];
      mainImage.alt = product.name;
    }

    if (thumbsContainer) {
      thumbsContainer.innerHTML = images
        .map(
          (imgSrc, index) => `
            <button
              type="button"
              class="thumb-btn ${index === 0 ? 'active' : ''}"
              data-img-src="${imgSrc}"
              aria-label="ดูภาพตัวอย่างที่ ${index + 1}"
            >
              <img src="${imgSrc}" alt="${product.name} ภาพที่ ${index + 1}">
            </button>
          `
        )
        .join('');

      thumbsContainer.addEventListener('click', (event) => {
        const btn = event.target.closest('.thumb-btn');
        if (!btn) return;
        const newSrc = btn.getAttribute('data-img-src');
        if (newSrc && mainImage) {
          mainImage.src = newSrc;
        }
        thumbsContainer
          .querySelectorAll('.thumb-btn')
          .forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Render Related Products (อย่างน้อย 4 รายการ)
     ------------------------------------------------------------------------ */
  function renderRelatedProducts(currentProduct) {
    const grid = document.getElementById('relatedProductsGrid');
    if (!grid || typeof PRODUCTS_DATA === 'undefined' || !Array.isArray(PRODUCTS_DATA)) {
      return;
    }

    // จัดลำดับสินค้าหมวดหมู่เดียวกันขึ้นก่อน แล้วตามด้วยรายการอื่นจนครบ 4 รายการ
    const others = PRODUCTS_DATA.filter((item) => item.id !== currentProduct.id);
    const sameCategory = others.filter(
      (item) => item.category === currentProduct.category
    );
    const diffCategory = others.filter(
      (item) => item.category !== currentProduct.category
    );
    const relatedList = [...sameCategory, ...diffCategory].slice(0, 4);

    grid.innerHTML = relatedList
      .map((item) => {
        const detailUrl = `product-detail.html?id=${encodeURIComponent(item.id)}`;
        return `
          <article class="related-card">
            <a href="${detailUrl}" class="related-card-media" aria-label="ดูรายละเอียด ${item.name}">
              <img src="${item.image}" alt="${item.name}" loading="lazy">
            </a>
            <div class="related-card-body">
              <span class="related-card-cat">${item.categoryName}</span>
              <h3 class="related-card-title">
                <a href="${detailUrl}">${item.name}</a>
              </h3>
              <div class="related-card-footer">
                <span class="related-card-price">${SakuCommon.formatPrice(item.price)}</span>
                <a href="${detailUrl}" class="btn btn-outline btn-sm">ดูรายละเอียด</a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     5. ควบคุมจำนวนสินค้า (ป้องกันค่าติดลบหรือน้อยกว่า 1) และปุ่มสั่งซื้อ
     ------------------------------------------------------------------------ */
  function sanitizeQuantity(rawValue) {
    const parsed = parseInt(rawValue, 10);
    if (isNaN(parsed) || parsed < 1) {
      return 1;
    }
    if (parsed > 99) {
      return 99;
    }
    return parsed;
  }

  function initQuantityAndPurchaseControls() {
    const decreaseBtn = document.getElementById('qtyDecreaseBtn');
    const increaseBtn = document.getElementById('qtyIncreaseBtn');
    const qtyInput = document.getElementById('productQtyInput');
    const addToCartBtn = document.getElementById('addToCartDetailBtn');
    const buyNowBtn = document.getElementById('buyNowDetailBtn');
    const briefInput = document.getElementById('commissionBriefNote');

    if (qtyInput) {
      qtyInput.value = selectedQuantity;

      qtyInput.addEventListener('change', () => {
        selectedQuantity = sanitizeQuantity(qtyInput.value);
        qtyInput.value = selectedQuantity;
      });

      qtyInput.addEventListener('input', () => {
        if (qtyInput.value === '') return;
        selectedQuantity = sanitizeQuantity(qtyInput.value);
        qtyInput.value = selectedQuantity;
      });
    }

    if (decreaseBtn && qtyInput) {
      decreaseBtn.addEventListener('click', () => {
        selectedQuantity = Math.max(1, selectedQuantity - 1);
        qtyInput.value = selectedQuantity;
      });
    }

    if (increaseBtn && qtyInput) {
      increaseBtn.addEventListener('click', () => {
        selectedQuantity = Math.min(99, selectedQuantity + 1);
        qtyInput.value = selectedQuantity;
      });
    }

    if (addToCartBtn) {
      addToCartBtn.addEventListener('click', () => {
        if (!activeProduct) return;
        const note = briefInput ? briefInput.value.trim() : '';
        SakuCommon.addToCart(activeProduct.id, selectedQuantity, note);
      });
    }

    if (buyNowBtn) {
      buyNowBtn.addEventListener('click', () => {
        if (!activeProduct) return;
        const note = briefInput ? briefInput.value.trim() : '';
        const added = SakuCommon.addToCart(activeProduct.id, selectedQuantity, note);
        if (added) {
          window.location.href = 'cart.html';
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     6. Header Quick Search Bar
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
     Initialize Product Detail Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initHeaderSearch();
    activeProduct = resolveProductFromUrl();

    if (!activeProduct) {
      showNotFoundState();
      return;
    }

    renderProductDetail(activeProduct);
    renderRelatedProducts(activeProduct);
    initQuantityAndPurchaseControls();
  });
})();