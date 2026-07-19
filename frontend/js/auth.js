// js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    
    // --- LOGIN LOGIC ---
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorDiv = document.getElementById('error-message');
            const submitBtn = loginForm.querySelector('button[type="submit"]');

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Logging in...';
                errorDiv.style.display = 'none';

                // 1. Authenticate & extract response data
                const data = await api.login(email, password);
                
                // 2. Store token
                localStorage.setItem('access_token', data.access_token);

                // 3. Route based directly on the role returned from /login
                if (data.role === 'manager') {
                    window.location.href = 'manager-dashboard.html';
                } else {
                    window.location.href = 'employee-dashboard.html';
                }

            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.style.display = 'block';
                submitBtn.disabled = false;
                submitBtn.textContent = 'Sign In';
            }
        });
    }

    // --- REGISTER LOGIC ---
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        const passwordInput = document.getElementById('password');
        const confirmPasswordInput = document.getElementById('confirm-password');
        const submitBtn = registerForm.querySelector('button[type="submit"]');
        
        // Validation Rules UI Elements
        const ruleLength = document.getElementById('rule-length');
        const ruleUpper = document.getElementById('rule-upper');
        const ruleLower =document.getElementById('rule-lower');
        const ruleNumber =document.getElementById('rule-number');
        const ruleSpecial = document.getElementById('rule-special');
        const ruleMatch = document.getElementById('rule-match');

        let isPasswordValid = false;
        let isMatchValid = false;

        // Live Password Validation
        passwordInput.addEventListener('input', (e) => {
            const val = e.target.value;
            
            const hasLength = val.length >= 8;
            const hasUpper = /[A-Z]/.test(val);
            const hasLower= /[a-z]/.test(val);
            const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(val);
            const hasNumber =/\d/.test(val);

            updateRuleUI(ruleLength, hasLength);
            updateRuleUI(ruleUpper, hasUpper);
            updateRuleUI(ruleLower,hasLower);
            updateRuleUI(ruleSpecial, hasSpecial);
            updateRuleUI(ruleNumber, hasNumber);

            isPasswordValid = hasLength && hasUpper && hasLower && hasNumber && hasSpecial;
            checkFormValidity();
            checkPasswordMatch();
        });

        // Live Confirm Password Match
        confirmPasswordInput.addEventListener('input', checkPasswordMatch);

        function checkPasswordMatch() {
            const val1 = passwordInput.value;
            const val2 = confirmPasswordInput.value;
            isMatchValid = (val1 === val2 && val2 !== '');
            updateRuleUI(ruleMatch, isMatchValid);
            checkFormValidity();
        }

        function updateRuleUI(element, isValid) {
            if (isValid) {
                element.classList.remove('rule-invalid');
                element.classList.add('rule-valid');
            } else {
                element.classList.remove('rule-valid');
                element.classList.add('rule-invalid');
            }
        }

        function checkFormValidity() {
            submitBtn.disabled = !(isPasswordValid && isMatchValid);
        }

        // Form Submission
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('name').value;
            const email = document.getElementById('email').value;
            const password = passwordInput.value;
            const confirmPassword = confirmPasswordInput.value;
            const errorDiv = document.getElementById('error-message');

            try {
                submitBtn.disabled = true;
                submitBtn.textContent = 'Creating account...';
                errorDiv.style.display = 'none';

                // Send password and confirmPassword to the API
                await api.register(name, email, password, confirmPassword);
                
                // Redirect to login on success
                window.location.href = 'login.html';

            } catch (error) {
                errorDiv.textContent = error.message;
                errorDiv.style.display = 'block';
                submitBtn.disabled = false;
                submitBtn.textContent = 'Create Account';
            }
        });
    }
});