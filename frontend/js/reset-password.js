// js/reset-password.js

document.addEventListener('DOMContentLoaded', () => {

  // ── Elements ─────────────────────────────────────────────────────
  const formState        = document.getElementById('form-state');
  const tokenErrorState  = document.getElementById('token-error-state');
  const successState     = document.getElementById('success-state');
  const resetForm        = document.getElementById('reset-form');
  const newPasswordInput = document.getElementById('new-password');
  const confirmInput     = document.getElementById('confirm-password');
  const submitBtn        = document.getElementById('submit-btn');
  const errorDiv         = document.getElementById('error-message');

  // Validation rule elements
  const ruleLength  = document.getElementById('rule-length');
  const ruleUpper   = document.getElementById('rule-upper');
  const ruleSpecial = document.getElementById('rule-special');
  const ruleMatch   = document.getElementById('rule-match');

  // Strength meter
  const strengthFill  = document.getElementById('strength-fill');
  const strengthLabel = document.getElementById('strength-label');

  // ── Extract token from URL ────────────────────────────────────────
  const token = new URLSearchParams(window.location.search).get('token');

  if (!token) {
    // No token → show error state immediately
    formState.style.display       = 'none';
    tokenErrorState.style.display = 'block';
    return;
  }

  // ── Password validation state ─────────────────────────────────────
  let isPasswordValid = false;
  let isMatchValid    = false;

  const strengthLevels = [
    { w: '0%',   bg: 'transparent', txt: '' },
    { w: '33%',  bg: '#f87171',     txt: 'Weak' },
    { w: '66%',  bg: '#fb923c',     txt: 'Fair' },
    { w: '100%', bg: '#22c55e',     txt: 'Strong' },
  ];

  // ── Live password validation ──────────────────────────────────────
  newPasswordInput.addEventListener('input', () => {
    const v = newPasswordInput.value;

    const hasLength  = v.length >= 8;
    const hasUpper   = /[A-Z]/.test(v);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(v);

    updateRule(ruleLength,  hasLength);
    updateRule(ruleUpper,   hasUpper);
    updateRule(ruleSpecial, hasSpecial);

    // Strength meter
    const score = [hasLength, hasUpper, hasSpecial].filter(Boolean).length;
    const lvl = strengthLevels[score];
    strengthFill.style.width      = lvl.w;
    strengthFill.style.background = lvl.bg;
    strengthLabel.textContent     = lvl.txt;
    strengthLabel.style.color     = lvl.bg;

    isPasswordValid = hasLength && hasUpper && hasSpecial;
    checkMatch();
    checkSubmit();
  });

  // ── Live confirm validation ───────────────────────────────────────
  confirmInput.addEventListener('input', () => {
    checkMatch();
    checkSubmit();
  });

  function checkMatch() {
    const v1 = newPasswordInput.value;
    const v2 = confirmInput.value;
    isMatchValid = (v1 === v2 && v2 !== '');
    updateRule(ruleMatch, isMatchValid);
  }

  function checkSubmit() {
    submitBtn.disabled = !(isPasswordValid && isMatchValid);
  }

  function updateRule(el, valid) {
    el.classList.toggle('rule-valid',   valid);
    el.classList.toggle('rule-invalid', !valid);
  }

  // ── Show/hide password toggles ────────────────────────────────────
  const EYE_OPEN  = `<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>`;
  const EYE_SHUT  = `<path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>`;

  function bindEye(btnId, iconId, inputEl) {
    const btn  = document.getElementById(btnId);
    const icon = document.getElementById(iconId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const isHidden = inputEl.type === 'password';
      inputEl.type   = isHidden ? 'text' : 'password';
      icon.innerHTML = isHidden ? EYE_SHUT : EYE_OPEN;
    });
  }

  bindEye('eye1', 'eye1-icon', newPasswordInput);
  bindEye('eye2', 'eye2-icon', confirmInput);

  // ── Form submit ───────────────────────────────────────────────────
  if (!resetForm) return;

  resetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isPasswordValid || !isMatchValid) return;

    setLoading(true);
    hideError();

    const payload = {
      token,
      new_password:     newPasswordInput.value,
      confirm_password: confirmInput.value,
    };

    try {
      await api.request('/reset-password', 'POST', payload);

      // Show success — auto-redirect after 3 s
      formState.style.display   = 'none';
      successState.style.display = 'block';

      setTimeout(() => {
        window.location.href = 'login.html';
      }, 3000);

    } catch (err) {
      // Token expired / already used → switch to error state
      if (err.message && /expired|invalid|token/i.test(err.message)) {
        formState.style.display       = 'none';
        tokenErrorState.style.display = 'block';
      } else {
        showError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  });

  // ── Helpers ───────────────────────────────────────────────────────
  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
  }

  function showError(msg) {
    errorDiv.textContent   = msg;
    errorDiv.style.display = 'block';
  }

  function hideError() {
    errorDiv.style.display = 'none';
    errorDiv.textContent   = '';
  }
});