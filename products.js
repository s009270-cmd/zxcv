/* ==========================================================================
   PRODUCTS JS - สาคู ไม่ใช่ผลไม้ (Art Commission Platform)
   จัดการระบบค้นหา กรองหมวดหมู่ เรียงลำดับ และแสดงรายการสินค้า (products.html)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initProductsCatalog();
});

function initProductsCatalog() {
  const grid = document.getElementById('catalog-products-grid');
  const searchInput = document.getElementById('product-search-input');
  const clearSearchBtn = document.getElementById('clear-search-btn');
  const sortSelect = document.getElementById('product-sort-select');
  const filterBar = document.getElementById('category-filter-bar');
  const countText = document.getElementById('results-count-text');
  const emptyState = document.getElementById('empty-products-state');
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  const headerSearchShortcut = document.getElementById('header-search-shortcut');

  if (!grid || typeof ProductRepository === 'undefined') return;

  // สถานะตัวกรองปัจจุบัน
  const state = {
    category: 'all',
    search: '',
    sort: 'recommended'
  };

  // อ่านพารามิเตอร์ ?category=... จาก URL (กรณีคลิกมาจากหน้าแรก)
  const urlParams = new URLSearchParams(window.location.search);
  const initialCategory = urlParams.get('category');
  const validCategories = ['all', 'commission', 'live-cover', 'chibi', 'model'];
  if (initialCategory && validCategories.includes(initialCategory)) {
    state.category = initialCategory;
  }

  // อัปเดตสถานะปุ่ม Active ของหมวดหมู่
  function syncCategoryButtons() {
    if (!filterBar) return;
    const buttons = filterBar.querySelectorAll('.filter-pill');
    buttons.forEach((btn) => {
      const btnCat = btn.getAttribute('data-category');
      btn.classList.toggle('active', btnCat === state.category);
    });
  }

  // กรองและเรียงลำดับข้อมูลสินค้า
  function getFilteredAndSortedProducts() {
    let items = [...ProductRepository.getAll()];

    // 1. กรองตามหมวดหมู่
    if (state.category !== 'all') {
      items = items.filter((item) => item.category === state.category);
    }

    // 2. กรองตามคำค้นหา (ชื่อสินค้า / หมวดหมู่ / รายละเอียด)
    const keyword = state.search.trim().toLowerCase();
    if (keyword) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(keyword) ||
          item.categoryName.toLowerCase().includes(keyword) ||
          item.shortDesc.toLowerCase().includes(keyword)
      );
    }

    // 3. เรียงลำดับสินค้า
    switch (state.sort) {
      case 'price-asc':
        items.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        items.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        items.sort((a, b) => a.name.localeCompare(b.name, 'th'));
        break;
      case 'recommended':
      default:
        // แสดงสินค้าแนะนำ (featured) ก่อน แล้วเรียงตามลำดับปกติ
        items.sort((a, b) => Number(b.featured) - Number(a.featured));
        break;
    }

    return items;
  }

  // เรนเดอร์การ์ดสินค้าลงใน Grid
  function renderProducts() {
    const filteredProducts = getFilteredAndSortedProducts();

    // อัปเดตข้อความแสดงจำนวนสินค้าที่ค้นพบ
    if (countText) {
      countText.innerHTML = `พบแพ็กเกจงานวาดทั้งหมด <strong>${filteredProducts.length}</strong> รายการ`;
    }

    // แสดง/ซ่อนปุ่มล้างคำค้นหา
    if (clearSearchBtn) {
      clearSearchBtn.classList.toggle('visible', state.search.trim().length > 0);
    }

    // กรณีไม่พบสินค้า
    if (filteredProducts.length === 0) {
      grid.innerHTML = '';
      if (emptyState) emptyState.hidden = false;
      return;
    }

    if (emptyState) emptyState.hidden = true;

    grid.innerHTML = filteredProducts
      .map((product) => {
        const highlightBadge = product.featured
          ? '<span class="product-tag-highlight tag-bestseller">Best Seller</span>'
          : '<span class="product-tag-highlight tag-new">New</span>';

        return `
          <article class="product-card">
            <a href="product-detail.html?id=${encodeURIComponent(product.id)}" class="product-card-img-wrap">
              <img src="${product.image}" alt="${product.name}" onerror="this.src='https://placehold.co/400x300/FADADD/4A3525?text=${encodeURIComponent(product.code)}'">
              <span class="product-badge">${product.categoryName}</span>
              ${highlightBadge}
            </a>
            <div class="product-card-body">
              <div class="product-meta-spec">⏱ ระยะเวลา: ${product.turnaround}</div>
              <h3 class="product-card-title">
                <a href="product-detail.html?id=${encodeURIComponent(product.id)}">${product.name}</a>
              </h3>
              <p class="product-card-desc">${product.shortDesc}</p>
              <div class="product-card-footer">
                <span class="product-price">${formatPrice(product.price)}</span>
                <div class="catalog-card-actions">
                  <a href="product-detail.html?id=${encodeURIComponent(product.id)}" class="btn btn-outline btn-sm">
                    View Details
                  </a>
                  <button type="button" class="btn btn-primary btn-sm add-to-cart-btn" data-product-id="${product.id}">
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    // ผูก Event ปุ่ม Add to Cart
    grid.querySelectorAll('.add-to-cart-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const productId = btn.getAttribute('data-product-id');
        if (typeof CartManager !== 'undefined') {
          CartManager.addItem(productId, 1, { usageType: 'personal' });
        }
      });
    });
  }

  // Event: คลิกเปลี่ยนหมวดหมู่
  if (filterBar) {
    filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-category') || 'all';
        syncCategoryButtons();
        renderProducts();
      });
    });
  }

  // Event: พิมพ์ค้นหา
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderProducts();
    });
  }

  // Event: ล้างคำค้นหา
  if (clearSearchBtn && searchInput) {
    clearSearchBtn.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      searchInput.focus();
      renderProducts();
    });
  }

  // Event: เปลี่ยนการเรียงลำดับ
  if (sortSelect) {
    sortSelect.addEventListener('change', (e) => {
      state.sort = e.target.value;
      renderProducts();
    });
  }

  // Event: ปุ่มรีเซ็ตตัวกรองทั้งหมดเมื่อไม่พบสินค้า
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      state.category = 'all';
      state.search = '';
      state.sort = 'recommended';
      if (searchInput) searchInput.value = '';
      if (sortSelect) sortSelect.value = 'recommended';
      syncCategoryButtons();
      renderProducts();
    });
  }

  // Event: ไอคอนค้นหาบน Header ให้โฟกัสไปที่ช่องค้นหาทันที
  if (headerSearchShortcut && searchInput) {
    headerSearchShortcut.addEventListener('click', (e) => {
      e.preventDefault();
      searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchInput.focus();
    });
  }

  // เริ่มต้นแสดงผลครั้งแรก
  syncCategoryButtons();
  renderProducts();
}