/* ==========================================================================
   ร้าน: สาคู ไม่ใช่ผลไม้ | คำขวัญ: ชอบก็จัดประหยัดทำไม
   ไฟล์: js/auth.js
   หน้าที่: สคริปต์จัดการระบบสมาชิกจำลองสำหรับหน้า login.html และ register.html
   หมายเหตุ: localStorage ไม่ปลอดภัยสำหรับการเก็บรหัสผ่านจริง ใช้เพื่อการเรียนรู้เท่านั้น
   ========================================================================== */

const SakuAuth = (() => {
  const MEMBERS_STORAGE_KEY = 'saku_art_members_v1';
  const REMEMBER_EMAIL_KEY = 'saku_art_remember_email_v1';

  // บัญชีสมาชิกจำลองเริ่มต้นสำหรับทดสอบระบบ
  const DEFAULT_DEMO_MEMBERS = [
    {
      id: 'mem_demo_01',
      name: 'สาคู หวานละมุน',
      email: 'saku@example.com',
      phone: '0812345678',
      password: '123456',
      createdAt: '2026-01-01T10:00:00.000Z'
    }
  ];

  /* ------------------------------------------------------------------------
     1. จัดการรายชื่อสมาชิกจำลองใน localStorage
     ------------------------------------------------------------------------ */
  function getMembers() {
    let members = [];
    try {
      const raw = localStorage.getItem(MEMBERS_STORAGE_KEY);
      members = raw ? JSON.parse(raw) : [];
    } catch (error) {
      members = [];
    }

    if (!Array.isArray(members) || members.length === 0) {
      localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(DEFAULT_DEMO_MEMBERS));
      return [...DEFAULT_DEMO_MEMBERS];
    }

    // ตรวจสอบให้แน่ใจว่ามีบัญชีทดลองพื้นฐานอยู่เสมอ
    const hasDemo = members.some(
      (m) => (m.email || '').toLowerCase() === 'saku@example.com'
    );
    if (!hasDemo) {
      members.unshift(DEFAULT_DEMO_MEMBERS[0]);
      localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(members));
    }

    return members;
  }

  function saveMembers(membersList) {
    localStorage.setItem(MEMBERS_STORAGE_KEY, JSON.stringify(membersList));
  }

  function registerDemoMember({ name, email, phone, password }) {
    const members = getMembers();
    const normalizedEmail = email.trim().toLowerCase();

    const exists = members.some(
      (m) => (m.email || '').toLowerCase() === normalizedEmail
    );
    if (exists) {
      return { ok: false, message: 'อีเมลนี้ถูกสมัครสมาชิกไว้ในระบบแล้ว กรุณาใช้อีเมลอื่นหรือเข้าสู่ระบบ' };
    }

    const newMember = {
      id: 'mem_' + Date.now(),
      name: name.trim(),
      email: normalizedEmail,
      phone: (phone || '').trim(),
      password: password,
      createdAt: new Date().toISOString()
    };

    members.push(newMember);
    saveMembers(members);
    return { ok: true, member: newMember };
  }

  /* ------------------------------------------------------------------------
     2. ตรวจสอบ Redirect URL หลังเข้าสู่ระบบ
     ------------------------------------------------------------------------ */
  function getPostLoginRedirectUrl() {
    const params = new URLSearchParams(window.location.search);
    const redirectParam = (params.get('redirect') || '').trim();

    const allowedPages = [
      'index.html',
      'products.html',
      'product-detail.html',
      'cart.html',
      'checkout.html',
      'orders.html',
      'about.html',
      'contact.html'
    ];

    if (redirectParam) {
      const basePage = redirectParam.split('?')[0];
      if (allowedPages.includes(basePage)) {
        return redirectParam;
      }
    }

    return 'index.html';
  }

  /* ------------------------------------------------------------------------
     3. UI Helpers สำหรับ Form Validation & Show/Hide Password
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

  function showAuthAlert(boxId, message, type = 'error') {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.textContent = message;
    box.className = `auth-alert ${type}`;
  }

  function hideAuthAlert(boxId) {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.className = 'auth-alert hidden';
    box.textContent = '';
  }

  function initPasswordToggleButtons() {
    const toggleBtns = document.querySelectorAll('.toggle-password-btn');
    toggleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetId = btn.getAttribute('data-target');
        const input = targetId ? document.getElementById(targetId) : null;
        if (!input) return;

        const isPassword = input.type === 'password';
        input.type = isPassword ? 'text' : 'password';

        const eyeOpen = btn.querySelector('.icon-eye-open');
        const eyeClosed = btn.querySelector('.icon-eye-closed');
        if (eyeOpen && eyeClosed) {
          eyeOpen.classList.toggle('hidden', isPassword);
          eyeClosed.classList.toggle('hidden', !isPassword);
        }
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. ตรวจสอบสถานะล็อกอินปัจจุบันในหน้า Auth
     ------------------------------------------------------------------------ */
  function checkExistingLoginSession() {
    const loggedBox = document.getElementById('alreadyLoggedBox');
    const loggedText = document.getElementById('alreadyLoggedText');
    const logoutBtn = document.getElementById('switchAccountLogoutBtn');

    if (!loggedBox) return;

    const currentUser = SakuCommon.getCurrentUser();
    if (currentUser && currentUser.name) {
      loggedBox.classList.remove('hidden');
      if (loggedText) {
        loggedText.innerHTML = `คุณเข้าสู่ระบบในชื่อ <strong>${currentUser.name}</strong> (${currentUser.email}) อยู่แล้ว`;
      }
    } else {
      loggedBox.classList.add('hidden');
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        SakuCommon.logoutUser();
        loggedBox.classList.add('hidden');
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Logic เฉพาะหน้า login.html
     ------------------------------------------------------------------------ */
  function initLoginPage() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) return;

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');
    const rememberCheckbox = document.getElementById('rememberMeCheckbox');
    const forgotLink = document.getElementById('forgotPasswordLink');
    const forgotBox = document.getElementById('forgotPasswordBox');
    const fillDemoBtn = document.getElementById('fillDemoAccountBtn');

    const rememberedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (rememberedEmail && emailInput) {
      emailInput.value = rememberedEmail;
      if (rememberCheckbox) rememberCheckbox.checked = true;
    }

    if (forgotLink && forgotBox) {
      forgotLink.addEventListener('click', (event) => {
        event.preventDefault();
        const isHidden = forgotBox.classList.toggle('hidden');
        if (!isHidden) {
          SakuCommon.showToast('ระบบกู้คืนรหัสผ่านเป็นระบบจำลองเท่านั้น', 'warning');
        }
      });
    }

    if (fillDemoBtn && emailInput && passwordInput) {
      fillDemoBtn.addEventListener('click', () => {
        getMembers();
        emailInput.value = 'saku@example.com';
        passwordInput.value = '123456';
        setFieldError('loginEmail', 'errLoginEmail', '');
        setFieldError('loginPassword', 'errLoginPassword', '');
        hideAuthAlert('loginAlertBox');
        SakuCommon.showToast('กรอกข้อมูลบัญชีทดลองเรียบร้อยแล้ว กด Login ได้เลย!', 'default');
      });
    }

    loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      hideAuthAlert('loginAlertBox');

      const email = (emailInput?.value || '').trim().toLowerCase();
      const password = passwordInput?.value || '';
      let isValid = true;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('loginEmail', 'errLoginEmail', 'กรุณากรอกอีเมลให้ถูกต้อง');
        isValid = false;
      } else {
        setFieldError('loginEmail', 'errLoginEmail', '');
      }

      if (!password) {
        setFieldError('loginPassword', 'errLoginPassword', 'กรุณากรอกรหัสผ่าน');
        isValid = false;
      } else {
        setFieldError('loginPassword', 'errLoginPassword', '');
      }

      if (!isValid) return;

      const members = getMembers();
      const matchedMember = members.find(
        (m) => (m.email || '').toLowerCase() === email && m.password === password
      );

      if (!matchedMember) {
        showAuthAlert(
          'loginAlertBox',
          'เข้าสู่ระบบไม่สำเร็จ: อีเมลหรือรหัสผ่านไม่ถูกต้อง (หากยังไม่มีบัญชี กรุณากด Create Account)',
          'error'
        );
        SakuCommon.showToast('อีเมลหรือรหัสผ่านไม่ถูกต้อง', 'error');
        return;
      }

      if (rememberCheckbox && rememberCheckbox.checked) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, matchedMember.email);
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }

      SakuCommon.setCurrentUser({
        id: matchedMember.id,
        name: matchedMember.name,
        email: matchedMember.email,
        phone: matchedMember.phone || '',
        loggedInAt: new Date().toISOString()
      });

      showAuthAlert(
        'loginAlertBox',
        `เข้าสู่ระบบสำเร็จ! ยินดีต้อนรับคุณ ${matchedMember.name} กำลังพากลับสู่หน้าหลัก...`,
        'success'
      );
      SakuCommon.showToast(`ยินดีต้อนรับคุณ ${matchedMember.name}!`, 'success');

      const nextUrl = getPostLoginRedirectUrl();
      setTimeout(() => {
        window.location.href = nextUrl;
      }, 900);
    });
  }

  /* ------------------------------------------------------------------------
     6. Logic เฉพาะหน้า register.html
     ------------------------------------------------------------------------ */
  function initRegisterPage() {
    const registerForm = document.getElementById('registerForm');
    if (!registerForm) return;

    const fullNameInput = document.getElementById('regFullName');
    const emailInput = document.getElementById('regEmail');
    const phoneInput = document.getElementById('regPhone');
    const passwordInput = document.getElementById('regPassword');
    const confirmPasswordInput = document.getElementById('regConfirmPassword');
    const termsCheckbox = document.getElementById('acceptTermsCheckbox');

    registerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      hideAuthAlert('registerAlertBox');

      const fullName = (fullNameInput?.value || '').trim();
      const email = (emailInput?.value || '').trim().toLowerCase();
      const phone = (phoneInput?.value || '').trim();
      const password = passwordInput?.value || '';
      const confirmPassword = confirmPasswordInput?.value || '';
      const acceptedTerms = Boolean(termsCheckbox?.checked);

      let isValid = true;

      // ตรวจสอบชื่อ-นามสกุล
      if (fullName.length < 3) {
        setFieldError('regFullName', 'errRegFullName', 'กรุณากรอกชื่อ-นามสกุลอย่างน้อย 3 ตัวอักษร');
        isValid = false;
      } else {
        setFieldError('regFullName', 'errRegFullName', '');
      }

      // ตรวจสอบรูปแบบอีเมล
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError('regEmail', 'errRegEmail', 'กรุณากรอกรูปแบบอีเมลให้ถูกต้อง');
        isValid = false;
      } else {
        setFieldError('regEmail', 'errRegEmail', '');
      }

      // ตรวจสอบเบอร์โทรศัพท์
      if (!/^0\d{8,9}$/.test(phone)) {
        setFieldError('regPhone', 'errRegPhone', 'กรุณากรอกเบอร์โทรศัพท์ 9-10 หลัก (ขึ้นต้นด้วย 0)');
        isValid = false;
      } else {
        setFieldError('regPhone', 'errRegPhone', '');
      }

      // ตรวจสอบรหัสผ่าน
      if (password.length < 6) {
        setFieldError('regPassword', 'errRegPassword', 'กรุณากำหนดรหัสผ่านอย่างน้อย 6 ตัวอักษร');
        isValid = false;
      } else {
        setFieldError('regPassword', 'errRegPassword', '');
      }

      // ตรวจสอบการยืนยันรหัสผ่าน
      if (!confirmPassword || confirmPassword !== password) {
        setFieldError('regConfirmPassword', 'errRegConfirmPassword', 'รหัสผ่านยืนยันไม่ตรงกับรหัสผ่านที่ตั้งไว้');
        isValid = false;
      } else {
        setFieldError('regConfirmPassword', 'errRegConfirmPassword', '');
      }

      // ตรวจสอบการยอมรับเงื่อนไข
      if (!acceptedTerms) {
        setFieldError('acceptTermsCheckbox', 'errRegTerms', 'กรุณาติ๊กยอมรับเงื่อนไขการใช้งานก่อนสมัครสมาชิก');
        isValid = false;
      } else {
        setFieldError('acceptTermsCheckbox', 'errRegTerms', '');
      }

      if (!isValid) {
        const firstInvalid = registerForm.querySelector('.form-control.is-invalid');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      // ตรวจสอบอีเมลซ้ำและบันทึกสมาชิกจำลองลง localStorage
      const result = registerDemoMember({
        name: fullName,
        email: email,
        phone: phone,
        password: password
      });

      if (!result.ok) {
        setFieldError('regEmail', 'errRegEmail', result.message);
        showAuthAlert('registerAlertBox', result.message, 'error');
        SakuCommon.showToast('อีเมลนี้ถูกใช้งานแล้ว', 'error');
        if (emailInput) emailInput.focus();
        return;
      }

      // บันทึกอีเมลที่สมัครใหม่ไว้ช่วยให้กรอกสะดวกในหน้า login.html
      localStorage.setItem(REMEMBER_EMAIL_KEY, result.member.email);

      showAuthAlert(
        'registerAlertBox',
        `สมัครสมาชิกสำเร็จ! ยินดีต้อนรับคุณ ${result.member.name} กำลังพาไปยังหน้าเข้าสู่ระบบ (login.html)...`,
        'success'
      );
      SakuCommon.showToast('สมัครสมาชิกสำเร็จแล้ว!', 'success');

      setTimeout(() => {
        window.location.href = 'login.html';
      }, 1100);
    });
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
     Initialize Auth Module
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    getMembers();
    initHeaderSearch();
    initPasswordToggleButtons();
    checkExistingLoginSession();
    initLoginPage();
    initRegisterPage();
  });

  return {
    getMembers,
    registerDemoMember
  };
})();