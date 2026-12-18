/* ==========================================================================
   ORDERS JS - สาคู ไม่ใช่ผลไม้ (Art Commission Platform)
   จัดการแสดงประวัติคำสั่งซื้อของสมาชิกจาก localStorage และ Order Detail Modal (orders.html)
   ใช้โครงสร้างข้อมูลคำสั่งซื้อจาก checkout.js
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initOrdersPage();
});

function initOrdersPage() {
  const loginGuard = document.getElementById('orders-login-guard');
  const authView = document.getElementById('orders-authenticated-view');
  const logoutBtn = document.getElementById('orders-logout-btn');

  // 1. ป้องกันผู้ใช้ที่ไม่ได้เข้าสู่ระบบเข้าถึงข้อมูลสมาชิก
  const currentUser = typeof AuthManager !== 'undefined' ? AuthManager.getCurrentUser() : null;

  if (!currentUser) {
    if (loginGuard) loginGuard.hidden = false;
    if (authView) authView.hidden = true;
    return;
  }

  // ผู้ใช้เข้าสู่ระบบแล้ว -> แสดงเนื้อหาหลัก
  if (loginGuard) loginGuard.hidden = true;
  if (authView) authView.hidden = false;

  // 2. แสดงข้อมูลสมาชิกที่เข้าสู่ระบบ
  renderMemberHeader(currentUser);

  // ปุ่มออกจากระบบในหน้า My Orders
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      if (typeof AuthManager !== 'undefined') {
        AuthManager.logout();
      }
      window.location.href = 'login.html';
    });
  }

  // 3. อ่านและกรองคำสั่งซื้อของสมาชิกที่เข้าสู่ระบบ
  const memberOrders = getOrdersForCurrentUser(currentUser);

  // 4. แสดงรายการคำสั่งซื้อ (หรือแสดง Empty State หากไม่มี)
  renderOrdersList(memberOrders);

  // 5. ตั้งค่า Order Detail Modal
  initOrderDetailModal();
}

/* ==========================================================================
   แสดงข้อมูลสมาชิกที่เข้าสู่ระบบ
   ========================================================================== */
function renderMemberHeader(user) {
  const avatarEl = document.getElementById('orders-member-avatar');
  const nameEl = document.getElementById('orders-member-name');
  const emailEl = document.getElementById('orders-member-email');

  if (avatarEl && user.name) {
    avatarEl.textContent = user.name.charAt(0).toUpperCase();
  }
  if (nameEl) nameEl.textContent = user.name;
  if (emailEl) emailEl.textContent = user.email;
}

/* ==========================================================================
   อ่านข้อมูลคำสั่งซื้อจาก localStorage และเรียงลำดับคำสั่งซื้อล่าสุดก่อน
   ========================================================================== */
function getOrdersForCurrentUser(user) {
  let allOrders = [];
  try {
    const ordersKey = typeof STORAGE_KEYS !== 'undefined' ? STORAGE_KEYS.ORDERS : 'saku_art_orders_v1';
    const raw = localStorage.getItem(ordersKey);
    allOrders = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Error reading orders from localStorage:', e);
    allOrders = [];
  }

  const userEmailLower = (user.email || '').trim().toLowerCase();

  // กรองคำสั่งซื้อที่เป็นของสมาชิกคนนี้ (ตรงกับ userId หรืออีเมลผู้สั่งซื้อ)
  const filtered = allOrders.filter((order) => {
    const orderEmail = order.customer && order.customer.email ? order.customer.email.trim().toLowerCase() : '';
    return order.userId === user.id || (userEmailLower && orderEmail === userEmailLower);
  });

  // เรียงลำดับคำสั่งซื้อล่าสุดขึ้นก่อน (Descending by createdAt)
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return filtered;
}

/* ==========================================================================
   เรนเดอร์การ์ดประวัติคำสั่งซื้อ
   ========================================================================== */
function renderOrdersList(orders) {
  const emptyState = document.getElementById('empty-orders-state');
  const listContainer = document.getElementById('orders-list-container');
  const totalCountEl = document.getElementById('orders-total-count');

  if (totalCountEl) {
    totalCountEl.textContent = `${orders.length} รายการ`;
  }

  if (!orders || orders.length === 0) {
    if (emptyState) emptyState.hidden = false;
    if (listContainer) listContainer.innerHTML = '';
    return;
  }

  if (emptyState) emptyState.hidden = true;
  if (!listContainer) return;

  listContainer.innerHTML = orders
    .map((order, index) => {
      const totalItemsQty = (order.items || []).reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
      const fallbackImg = 'https://placehold.co/120x120/FADADD/4A3525?text=ART';

      // แสดงตัวอย่างรายการสินค้าสูงสุด 2 รายการแรกในการ์ดหลัก
      const previewItemsHtml = (order.items || [])
        .slice(0, 2)
        .map(
          (item) => `
          <div class="order-preview-item">
            <img src="${item.image}" alt="${item.name}" onerror="this.src='${fallbackImg}'">
            <div class="order-preview-info">
              <h4>${item.name}</h4>
              <span>${item.usageLabel || 'Personal'} × ${item.quantity} คิว</span>
            </div>
          </div>
        `
        )
        .join('');

      const remainingCount = (order.items || []).length - 2;
      const moreItemsNote =
        remainingCount > 0
          ? `<span class="order-date-text">+ และอีก ${remainingCount} รายการในคำสั่งซื้อนี้</span>`
          : '';

      return `
        <article class="order-card">
          <div class="order-card-header">
            <div class="order-id-group">
              <span class="order-id-badge">🧾 ${order.orderId}</span>
              <span class="order-date-text">สั่งซื้อเมื่อ: ${formatDateThai(order.createdAt)}</span>
            </div>
            <span class="status-badge status-working">${order.status || 'กำลังรอคิววาด (Demo)'}</span>
          </div>

          <div class="order-card-body">
            <div class="order-items-preview">
              ${previewItemsHtml}
              ${moreItemsNote}
            </div>

            <div class="order-summary-actions">
              <div class="order-meta-numbers">
                <span class="order-qty-summary">จำนวนรวมทั้งหมด ${totalItemsQty} คิว</span>
                <span class="order-total-price">${formatPrice(order.totalAmount)}</span>
              </div>
              <button
                type="button"
                class="btn btn-outline btn-sm view-order-detail-btn"
                data-order-index="${index}"
              >
                🔍 View Details
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  // ผูก Event ปุ่ม View Details เพื่อเปิด Order Detail Modal
  listContainer.querySelectorAll('.view-order-detail-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-order-index'));
      const selectedOrder = orders[idx];
      if (selectedOrder) {
        openOrderDetailModal(selectedOrder);
      }
    });
  });
}

/* ==========================================================================
   จัดการ Order Detail Modal
   ========================================================================== */
function initOrderDetailModal() {
  const modal = document.getElementById('order-detail-modal');
  const closeBtn = document.getElementById('close-order-modal-btn');
  const doneBtn = document.getElementById('modal-done-btn');
  const backdrop = document.getElementById('close-order-modal-backdrop');

  if (!modal) return;

  function closeModal() {
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (doneBtn) doneBtn.addEventListener('click', closeModal);
  if (backdrop) backdrop.addEventListener('click', closeModal);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });
}

function openOrderDetailModal(order) {
  const modal = document.getElementById('order-detail-modal');
  const titleEl = document.getElementById('modal-order-title');
  const bodyEl = document.getElementById('order-modal-body');

  if (!modal || !bodyEl) return;

  if (titleEl) {
    titleEl.textContent = `Order ID: ${order.orderId}`;
  }

  const customer = order.customer || {};
  const addressFull = [customer.address, customer.district ? `อ.${customer.district}` : '', customer.province ? `จ.${customer.province}` : '', customer.zipCode]
    .filter(Boolean)
    .join(' ');

  const itemsRowsHtml = (order.items || [])
    .map((item) => {
      const lineTotal = (Number(item.unitPrice) || 0) * (Number(item.quantity) || 1);
      const noteHtml = item.note ? `<span class="modal-item-note">บรีฟงาน: ${item.note}</span>` : '';
      return `
        <tr>
          <td>
            <a href="product-detail.html?id=${encodeURIComponent(item.productId)}"><strong>${item.name}</strong></a>
            <div class="order-date-text">${item.usageLabel || 'ใช้งานส่วนตัว (Personal)'}</div>
            ${noteHtml}
          </td>
          <td>${item.quantity}</td>
          <td>${formatPrice(item.unitPrice)}</td>
          <td><strong>${formatPrice(lineTotal)}</strong></td>
        </tr>
      `;
    })
    .join('');

  const subtotalVal = typeof order.subtotal === 'number' ? order.subtotal : order.totalAmount;
  const discountVal = Number(order.discountAmount) || 0;
  const shippingVal = Number(order.shippingFee) || 0;

  bodyEl.innerHTML = `
    <div class="modal-info-grid">
      <div class="modal-info-block">
        <h4>ข้อมูลลูกค้าและที่อยู่จัดส่ง</h4>
        <p><strong>ชื่อผู้สั่ง:</strong> ${customer.fullName || '-'}</p>
        <p><strong>เบอร์โทร:</strong> ${customer.phone || '-'}</p>
        <p><strong>อีเมล:</strong> ${customer.email || '-'}</p>
        <p><strong>ที่อยู่:</strong> ${addressFull || '-'}</p>
      </div>
      <div class="modal-info-block">
        <h4>ข้อมูลคำสั่งซื้อและการชำระเงิน</h4>
        <p><strong>วันที่สั่งซื้อ:</strong> ${formatDateThai(order.createdAt)}</p>
        <p><strong>สถานะ:</strong> <span class="status-badge status-working">${order.status || 'กำลังรอคิววาด (Demo)'}</span></p>
        <p><strong>การจัดส่ง:</strong> ${order.deliveryMethod || 'Standard Delivery'}</p>
        <p><strong>วิธีชำระเงิน:</strong> ${order.paymentMethod || 'QR Payment (จำลอง)'}</p>
      </div>
    </div>

    <div>
      <table class="modal-items-table">
        <thead>
          <tr>
            <th>รายการแพ็กเกจงานวาด</th>
            <th>จำนวน</th>
            <th>ราคา/หน่วย</th>
            <th>รวม</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRowsHtml}
        </tbody>
      </table>
    </div>

    <div class="modal-totals-box">
      <div class="modal-total-row">
        <span>ยอดรวมค่าบริการ (Subtotal)</span>
        <span>${formatPrice(subtotalVal)}</span>
      </div>
      <div class="modal-total-row">
        <span>ส่วนลด ${order.couponCode ? `(${order.couponCode})` : ''}</span>
        <span>${discountVal > 0 ? `-${formatPrice(discountVal)}` : '0 บาท'}</span>
      </div>
      <div class="modal-total-row">
        <span>ค่าจัดส่ง (${order.deliveryMethod || 'Standard'})</span>
        <span>${shippingVal === 0 ? 'ฟรี (0 บาท)' : formatPrice(shippingVal)}</span>
      </div>
      <div class="modal-total-row grand">
        <span>ยอดชำระทั้งหมด (Grand Total)</span>
        <span>${formatPrice(order.totalAmount)}</span>
      </div>
    </div>
  `;

  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
}