// js/api.js

const API_BASE_URL = 'http://127.0.0.1:8000'; 

const api = {
    async request(endpoint, method = 'GET', body = null) {
        const headers = {
            'Content-Type': 'application/json'
        };

        const token = localStorage.getItem('access_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const config = {
            method,
            headers
        };

        if (body) {
            config.body = JSON.stringify(body);
        }

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.detail || data.message || 'An error occurred');
            }

            return data;
        } catch (error) {
            console.error('API Request Error:', error);
            throw error;
        }
    },

    async login(email, password) {
        return this.request('/login', 'POST', { email, password });
    },

    async register(name, email, password, confirm_password) {
        return this.request('/register', 'POST', { name, email, password, confirm_password });
    },

    async getMe() {
        return this.request('/me', 'GET');
    }
};