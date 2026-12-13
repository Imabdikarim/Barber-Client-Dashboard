import { defineStore } from 'pinia';
import { ref } from 'vue';
import { api, bearer, expectObject } from '../api';

const sessionKey = 'barber-staff-token';

export const useSessionStore = defineStore('session', () => {
    const token = ref('');
    const user = ref(null);
    const preview = ref(false);
    let restored = false;

    function clear() {
        token.value = '';
        user.value = null;
        preview.value = false;
        sessionStorage.removeItem(sessionKey);
    }

    async function signIn(email, password) {
        const { data } = await api.post('/login', { email, password });
        const session = expectObject(data);
        if (!session.token || !session.user) throw new Error('The sign-in response is missing a token or account.');

        if (!session.user.shops?.length) {
            await api.post('/logout', null, bearer(session.token)).catch(() => {});
            throw new Error('This account has no active shop membership.');
        }

        preview.value = false;
        token.value = session.token;
        user.value = session.user;
        sessionStorage.setItem(sessionKey, token.value);
    }

    function startPreview(role) {
        clear();
        preview.value = true;
        user.value = role === 'owner'
            ? { id: 101, name: 'Amina Hassan', demoRole: 'owner' }
            : { id: 102, name: 'Yusuf Ali', demoRole: 'barber' };
    }

    async function restore() {
        if (restored) return;
        restored = true;

        const saved = sessionStorage.getItem(sessionKey);
        if (!saved) return;

        try {
            const { data } = await api.get('/user', bearer(saved));
            const { user: account } = expectObject(data);
            if (!account?.shops?.length) throw new Error('No active shops.');
            token.value = saved;
            user.value = account;
        } catch {
            clear();
        }
    }

    async function signOut() {
        try {
            if (token.value) await api.post('/logout', null, bearer(token.value));
        } catch (error) {
            if (error.response?.status !== 401) throw error;
        }
        clear();
    }

    return { token, user, preview, signIn, startPreview, restore, signOut, clear };
});
