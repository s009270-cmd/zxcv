/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/contact.js
   หน้าที่: สคริปต์จำลองการส่งข้อความติดต่อร้านและ FAQ สำหรับหน้า contact.html
   หมายเหตุ: ใช้ localStorage จำลองการจัดเก็บข้อความเท่านั้น ไม่ได้ส่งถึงร้านจริง
   ========================================================================== */

(() => {
  const CONTACT_MESSAGES_KEY = 'saku_art_contact_messages_v1';

  /* ------------------------------------------------------------------------
     1. Utility & Storage Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }

  function getSavedMessages() {
    try {
      const raw = localStorage.getItem(CONTACT_MESSAGES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveMessageToLocalStorage(entry) {
    const list = getSavedMessages();
    list.unshift(entry);
    localStorage.setItem(CONTACT_MESSAGES_KEY, JSON.stringify(list));
    return list;
  }

  function formatThaiDateTime(isoString) {
    try {
      const date = new Date(isoString);
      return date.toLocaleString('th-TH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return isoString || '';
    }
  }

  /* ------------------------------------------------------------------------
     2. Prefill ข้อมูลหากสมาชิกเข้าสู่ระบบอยู่
     ------------------------------------------------------------------------ */
  function prefillLoggedInContactInfo() {
    const user = SakuCommon.getCurrentUser();
    if (!user) return;

    const nameInput = document.getElementById('contactName');
    const emailInput = document.getElementById('contactEmail');
    const phoneInput = document.getElementById('contactPhone');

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
     3. Form Validation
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

  function showContactAlert(htmlMessage, type = 'success') {
    const alertBox = document.getElementById('contactAlertBox');
    if (!alertBox) return;
    alertBox.innerHTML = htmlMessage;
    alertBox.className = `contact-alert ${type}`;
  }

  function validateContactForm() {
    let isValid = true;

    const name = (document.getElementById('contactName')?.value || '').trim();
    const email = (document.getElementById('contactEmail')?.value || '').trim();
    const phone = (document.getElementById('contactPhone')?.value || '').trim();
    const subject = (document.getElementById('contactSubject')?.value || '').trim();
    const message = (document.getElementById('contactMessage')?.value || '').trim();

    if (name.length < 2) {
      setFieldError('contactName', 'errContactName', 'กรุณากรอกชื่อผู้ติดต่อให้ครบถ้วน');
      isValid = false;
    } else {
      setFieldError('contactName', 'errContactName', '');
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError('contactEmail', 'errContactEmail', 'กรุณากรอกรูปแบบอีเมลให้ถูกต้อง');
      isValid = false;
    } else {
      setFieldError('contactEmail', 'errContactEmail', '');
    }

    if (!/^0\d{8,9}$/.test(phone)) {
      setFieldError('contactPhone', 'errContactPhone', 'กรุณากรอกเบอร์โทรศัพท์ 9-10 หลักให้ถูกต้อง');
      isValid = false;
    } else {
      setFieldError('contactPhone', 'errContactPhone', '');
    }

    if (!subject) {
      setFieldError('contactSubject', 'errContactSubject', 'กรุณาเลือกหัวข้อที่ต้องการติดต่อ');
      isValid = false;
    } else {
      setFieldError('contactSubject', 'errContactSubject', '');
    }

    if (message.length < 10) {
      setFieldError('contactMessage', 'errContactMessage', 'กรุณากรอกรายละเอียดข้อความอย่างน้อย 10 ตัวอักษร');
      isValid = false;
    } else {
      setFieldError('contactMessage', 'errContactMessage', '');
    }

    if (!isValid) {
      const firstInvalid = document.querySelector('#contactForm .form-control.is-invalid');
      if (firstInvalid) firstInvalid.focus();
    }

    return isValid;
  }

  /* ------------------------------------------------------------------------
     4. Render ประวัติข้อความจำลองใน localStorage
     ------------------------------------------------------------------------ */
  function renderSentHistory() {
    const historyBox = document.getElementById('sentHistoryBox');
    const historyListEl = document.getElementById('sentHistoryList');
    if (!historyBox || !historyListEl) return;

    const messages = getSavedMessages();
    if (messages.length === 0) {
      historyBox.classList.add('hidden');
      historyListEl.innerHTML = '';
      return;
    }

    historyBox.classList.remove('hidden');
    historyListEl.innerHTML = messages
      .slice(0, 5)
      .map(
        (item) => `
          <div class="sent-history-item">
            <div class="sent-history-item-top">
              <span>[${escapeHtml(item.refId)}] ${escapeHtml(item.subject)}</span>
              <span>${formatThaiDateTime(item.sentAt)}</span>
            </div>
            <p>ผู้ส่ง: ${escapeHtml(item.name)} (${escapeHtml(item.email)}) — ${escapeHtml(item.message)}</p>
          </div>
        `
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     5. Handle Contact Form Submit
     ------------------------------------------------------------------------ */
  function handleContactSubmit(event) {
    event.preventDefault();

    if (!validateContactForm()) {
      SakuCommon.showToast('กรุณากรอกข้อมูลในแบบฟอร์มให้ครบถ้วนและถูกต้อง', 'warning');
      return;
    }

    const name = document.getElementById('contactName').value.trim();
    const email = document.getElementById('contactEmail').value.trim();
    const phone = document.getElementById('contactPhone').value.trim();
    const subject = document.getElementById('contactSubject').value.trim();
    const message = document.getElementById('contactMessage').value.trim();

    const refId = 'MSG-' + Date.now().toString().slice(-6);
    const simulatedEntry = {
      refId,
      name,
      email,
      phone,
      subject,
      message,
      sentAt: new Date().toISOString()
    };

    saveMessageToLocalStorage(simulatedEntry);
    renderSentHistory();

    showContactAlert(
      `<strong>บันทึกข้อความจำลองสำเร็จ! (รหัสอ้างอิง: ${escapeHtml(refId)})</strong><br>` +
        `ระบบได้บันทึกข้อความหัวข้อ “${escapeHtml(subject)}” ของคุณ ${escapeHtml(name)} ลงใน <code>localStorage</code> เรียบร้อยแล้ว ` +
        `<em>(หมายเหตุ: ระบบนี้เป็น Frontend Demo เท่านั้น ไม่ได้ส่งข้อความไปยังร้านค้าจริง)</em>`,
      'success'
    );

    SakuCommon.showToast(`บันทึกข้อความจำลอง ${refId} เรียบร้อยแล้ว`, 'success');

    // ล้างเฉพาะช่องหัวข้อและรายละเอียดข้อความเพื่อให้ส่งข้อความถัดไปได้ง่าย
    document.getElementById('contactSubject').value = '';
    document.getElementById('contactMessage').value = '';
  }

  /* ------------------------------------------------------------------------
     6. FAQ Accordion & Header Search
     ------------------------------------------------------------------------ */
  function initFaqAccordion() {
    const faqItems = document.querySelectorAll('#faqAccordion .faq-item');
    faqItems.forEach((item) => {
      const btn = item.querySelector('.faq-question');
      if (!btn) return;

      btn.addEventListener('click', () => {
        const isCurrentlyActive = item.classList.contains('active');

        faqItems.forEach((other) => {
          other.classList.remove('active');
          const otherBtn = other.querySelector('.faq-question');
          if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        });

        if (!isCurrentlyActive) {
          item.classList.add('active');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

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
     Initialize Contact Page
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initHeaderSearch();
    initFaqAccordion();
    prefillLoggedInContactInfo();
    renderSentHistory();

    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', handleContactSubmit);
    }

    const clearHistoryBtn = document.getElementById('clearContactHistoryBtn');
    if (clearHistoryBtn) {
      clearHistoryBtn.addEventListener('click', () => {
        localStorage.removeItem(CONTACT_MESSAGES_KEY);
        renderSentHistory();
        SakuCommon.showToast('ล้างประวัติข้อความจำลองเรียบร้อยแล้ว', 'default');
      });
    }
  });
})();