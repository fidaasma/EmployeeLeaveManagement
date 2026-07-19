// js/forgot-password.js

document.addEventListener('DOMContentLoaded', () => {
  const forgotForm   = document.getElementById('forgot-form');
  const emailInput   = document.getElementById('email');
  const submitBtn    = document.getElementById('submit-btn');
  const errorDiv     = document.getElementById('error-message');
  const formState    = document.getElementById('form-state');
  const successState = document.getElementById('success-state');
  const sentEmail    = document.getElementById('sent-email');
  const resendBtn    = document.getElementById('resend-btn');

  if (!forgotForm) return;

  // ── Shared submit logic ──────────────────────────────────────────
  async function sendResetLink(email) {
    setLoading(true);
    hideError();

    try {
      await api.request('/forgot-password', 'POST', { email });

      // Show success state
      sentEmail.textContent = email;
      formState.style.display    = 'none';
      successState.style.display = 'block';

    } catch (err) {
      showError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  // ── Form submit ──────────────────────────────────────────────────
  forgotForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = emailInput.value.trim();
    if (!email) { showError('Please enter your email address.'); return; }
    await sendResetLink(email);
  });

  // ── Resend button ────────────────────────────────────────────────
  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      const email = emailInput.value.trim();
      if (!email) return;

      resendBtn.disabled     = true;
      resendBtn.textContent  = 'Sending…';

      try {
        await api.request('/forgot-password', 'POST', { email });
        resendBtn.textContent = 'Sent!';
        setTimeout(() => {
          resendBtn.textContent = 'Resend email';
          resendBtn.disabled    = false;
        }, 3000);
      } catch (err) {
        resendBtn.textContent = 'Failed — try again';
        resendBtn.disabled    = false;
      }
    });
  }

  // ── Helpers ──────────────────────────────────────────────────────
  function setLoading(on) {
    submitBtn.disabled = on;
    submitBtn.classList.toggle('loading', on);
  }

  function showError(msg) {
    errorDiv.textContent    = msg;
    errorDiv.style.display  = 'block';
  }

  function hideError() {
    errorDiv.style.display = 'none';
    errorDiv.textContent   = '';
  }
});