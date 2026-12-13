import axios from 'axios';

export const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    timeout: 12_000,
    headers: { Accept: 'application/json' },
});

export function bearer(token, signal) {
    return { headers: { Authorization: 'Bearer ' + token }, signal };
}

export function apiMessage(error) {
    const body = error.response?.data;
    const firstFieldError = Object.values(body?.errors ?? {})[0]?.[0];
    if (error.response?.status === 405) {
        return 'This action is unavailable on the connected Laravel API. Check the appointment routes.';
    }
    if (!error.response && !error.message) return 'Could not reach Laravel.';
    if (!error.response && error.code) return 'Could not reach Laravel. Check that the server is running.';
    return firstFieldError || body?.message || error.message || 'The request could not be completed.';
}

export function expectObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error('Laravel did not return JSON. Check the API address and routes.');
    }
    return value;
}
