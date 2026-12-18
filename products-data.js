/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/products.js
   หน้าที่: สคริปต์เฉพาะหน้ารายการสินค้า (products.html) ค้นหา กรองหมวดหมู่ และเรียงลำดับ
   ========================================================================== */

(() => {
  const CATEGORY_DISPLAY_MAP = {
    commission: 'Cakes & Desserts • คอมมิชชั่น',
    'stream-cover': 'Bakery • ปกไลฟ์สตรีม',
    chibi: 'Coffee • งานจิบิ',
    model: 'Beverages • โมเดล'
  };

  const state = {
    searchQuery: '',
    selectedCategory: 'all',
    sortBy: 'recommended'
  };

  /* ------------------------------------------------------------------------
     1. อ่านค่า Query String จาก URL (เช่น ?category=commission&search=...)
     ------------------------------------------------------------------------ */
  function readUrlParameters() {
    const params = new URLSearchParams(window.location.search);
    const categoryParam = params.get('category');
    const searchParam = params.get('search');

    const validCategories = ['all', 'commission', 'stream-cover', 'chibi', 'model'];
    if (categoryParam && validCategories.includes(categoryParam)) {
      state.selectedCategory = categoryParam;
    }

    if (searchParam) {
      state.searchQuery = searchParam.trim();
    }
  }

  /* ------------------------------------------------------------------------
     2. ซิงก์ UI Controls ให้ตรงกับ State ปัจจุบัน
     ------------------------------------------------------------------------ */
  function syncControlsWithState() {
    const searchInput = document.getElementById('productSearchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const sortSelect = document.getElementById('productSortSelect');
    const filterChips = document.querySelectorAll('.filter-chip');
    const resetLink = document.getElementById('resetFiltersLink');

    if (searchInput) {
      searchInput.value = state.searchQuery;
    }

    if (clearBtn) {
      clearBtn.classList.toggle('hidden', state.searchQuery.length === 0);
    }

    if (sortSelect) {
      sortSelect.value = state.sortBy;
    }

    filterChips.forEach((chip) => {
      const cat = chip.getAttribute('data-category');
      chip.classList.toggle('active', cat === state.selectedCategory);
    });

    const hasActiveFilter =
      state.selectedCategory !== 'all' ||
      state.searchQuery.length > 0 ||
      state.sortBy !== 'recommended';

    if (resetLink) {
      resetLink.classList.toggle('hidden', !hasActiveFilter);
    }
  }

  /* ------------------------------------------------------------------------
     3. คัดกรองและเรียงลำดับข้อมูลสินค้า
     ------------------------------------------------------------------------ */
  function getFilteredAndSortedProducts() {
    if (typeof PRODUCTS_DATA === 'undefined' || !Array.isArray(PRODUCTS_DATA)) {
      return [];
    }

    const keyword = state.searchQuery.toLowerCase();

    const filtered = PRODUCTS_DATA.filter((product) => {
      const matchesCategory =
        state.selectedCategory === 'all' || product.category === state.selectedCategory;

      const searchableText = [
        product.name,
        product.categoryName,
        product.code,
        product.shortDesc,
        CATEGORY_DISPLAY_MAP[product.category] || ''
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = !keyword || searchableText.includes(keyword);

      return matchesCategory && matchesSearch;
    });

    const sorted = [...filtered];
    switch (state.sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'th'));
        break;
      case 'recommended':
      default:
        // รักษาลำดับแนะนำตามต้นฉบับ
        break;
    }

    return sorted;
  }

  /* ------------------------------------------------------------------------
     4. แสดงผลรายการสินค้าลงบน Product Grid
     ------------------------------------------------------------------------ */
  function renderCatalog() {
    const grid = document.getElementById('catalogProductGrid');
    const countText = document.getElementById('resultsCountText');
    const emptyState = document.getElementById('emptyProductsState');

    if (!grid) return;

    syncControlsWithState();
    const results = getFilteredAndSortedProducts();

    if (countText) {
      countText.innerHTML = `พบรายการสินค้าทั้งหมด <strong>${results.length}</strong> รายการ`;
    }

    if (results.length === 0) {
      grid.innerHTML = '';
      grid.classList.add('hidden');
      if (emptyState) emptyState.classList.remove('hidden');
      return;
    }

    grid.classList.remove('hidden');
    if (emptyState) emptyState.classList.add('hidden');

    grid.innerHTML = results
      .map((product) => {
        const detailUrl = `product-detail.html?id=${encodeURIComponent(product.id)}`;
        const isBestSeller = product.featured === true;
        const badgeLabel = isBestSeller ? 'Best Seller' : 'New';
        const badgeClass = isBestSeller ? 'is-bestseller' : 'is-new';
        const categoryDisplay = CATEGORY_DISPLAY_MAP[product.category] || product.categoryName;

        const oldPriceHtml = product.originalPrice
          ? `<span class="product-price-old">${SakuCommon.formatPrice(product.originalPrice)}</span>`
          : '';

        return `
          <article class="product-card">
            <a href="${detailUrl}" class="product-card-media" aria-label="ดูรายละเอียด ${product.name}">
              <img src="${product.image}" alt="${product.name}" loading="lazy">
              <span class="product-status-badge ${badgeClass}">${badgeLabel}</span>
            </a>

            <div class="product-card-body">
              <span class="product-card-category">${categoryDisplay}</span>
              <h2 class="product-card-title">
                <a href="${detailUrl}">${product.name}</a>
              </h2>
              <p class="product-card-desc">${product.shortDesc}</p>

              <div class="product-price-row">
                <div>
                  <span class="product-price-current">${SakuCommon.formatPrice(product.price)}</span>
                  ${oldPriceHtml}
                </div>
                <span class="product-turnaround">${product.turnaround}</span>
              </div>

              <div class="product-card-actions">
                <a href="${detailUrl}" class="btn btn-outline">View Details</a>
                <button
                  type="button"
                  class="btn btn-primary js-add-to-cart"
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
  }

  /* ------------------------------------------------------------------------
     5. รีเซ็ตตัวกรองทั้งหมดกลับเป็นค่าเริ่มต้น
     ------------------------------------------------------------------------ */
  function resetAllFilters() {
    state.searchQuery = '';
    state.selectedCategory = 'all';
    state.sortBy = 'recommended';

    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, '', cleanUrl);
    renderCatalog();
  }

  /* ------------------------------------------------------------------------
     6. ผูก Event Listeners ของหน้า Products
     ------------------------------------------------------------------------ */
  function bindEvents() {
    const searchInput = document.getElementById('productSearchInput');
    const clearBtn = document.getElementById('clearSearchBtn');
    const sortSelect = document.getElementById('productSortSelect');
    const filterChips = document.querySelectorAll('.filter-chip');
    const resetLink = document.getElementById('resetFiltersLink');
    const emptyResetBtn = document.getElementById('emptyResetBtn');
    const grid = document.getElementById('catalogProductGrid');

    // Header Quick Search
    const headerSearchToggle = document.getElementById('headerSearchToggle');
    const headerSearchBar = document.getElementById('headerSearchBar');
    const headerSearchForm = document.getElementById('headerSearchForm');
    const headerSearchInput = document.getElementById('headerSearchInput');

    if (headerSearchToggle && headerSearchBar) {
      headerSearchToggle.addEventListener('click', () => {
        const isOpen = headerSearchBar.classList.toggle('open');
        headerSearchToggle.classList.toggle('active', isOpen);
        if (isOpen && headerSearchInput) {
          headerSearchInput.value = state.searchQuery;
          headerSearchInput.focus();
        }
      });
    }

    if (headerSearchForm && headerSearchInput) {
      headerSearchForm.addEventListener('submit', (event) => {
        event.preventDefault();
        state.searchQuery = headerSearchInput.value.trim();
        renderCatalog();
        headerSearchBar.classList.remove('open');
        if (headerSearchToggle) headerSearchToggle.classList.remove('active');
      });
    }

    // Main Search Input
    if (searchInput) {
      searchInput.addEventListener('input', (event) => {
        state.searchQuery = event.target.value.trim();
        renderCatalog();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.searchQuery = '';
        renderCatalog();
        if (searchInput) searchInput.focus();
      });
    }

    // Sort Select
    if (sortSelect) {
      sortSelect.addEventListener('change', (event) => {
        state.sortBy = event.target.value;
        renderCatalog();
      });
    }

    // Category Filter Chips
    filterChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        state.selectedCategory = chip.getAttribute('data-category') || 'all';
        renderCatalog();
      });
    });

    // Reset Buttons
    if (resetLink) {
      resetLink.addEventListener('click', resetAllFilters);
    }

    if (emptyResetBtn) {
      emptyResetBtn.addEventListener('click', resetAllFilters);
    }

    // Add to Cart Delegation
    if (grid) {
      grid.addEventListener('click', (event) => {
        const addBtn = event.target.closest('.js-add-to-cart');
        if (!addBtn) return;
        const productId = addBtn.getAttribute('data-product-id');
        if (productId) {
          SakuCommon.addToCart(productId, 1);
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Initialize Products Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    readUrlParameters();
    bindEvents();
    renderCatalog();
  });
})();