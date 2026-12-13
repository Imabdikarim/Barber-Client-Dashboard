import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { api, apiMessage, bearer, expectObject } from '../api';
import { demoTeam, previewAppointments, transitions } from '../demo';
import { useSessionStore } from './session';

export const useWorkspaceStore = defineStore('workspace', () => {
    const session = useSessionStore();
    const shops = ref([]);
    const shopId = ref(null);
    const appointments = ref([]);
    const team = ref([]);
    const loading = ref(false);
    const ready = ref(false);
    const shopError = ref('');
    const appointmentError = ref('');
    const teamError = ref('');
    const page = ref(1);
    const hasNextPage = ref(false);
    const shop = computed(() => shops.value.find(item => item.id === shopId.value));
    const isOwner = computed(() => shop.value?.role === 'owner');
    let request;
    let shopRequest;
    let sample = [];

    function reset() {
        request?.abort();
        shopRequest?.abort();
        shops.value = [];
        shopId.value = null;
        appointments.value = [];
        team.value = [];
        loading.value = false;
        ready.value = false;
        shopError.value = '';
        appointmentError.value = '';
        teamError.value = '';
        page.value = 1;
        hasNextPage.value = false;
    }

    function list(value) {
        const { data } = expectObject(value);
        if (!Array.isArray(data)) throw new Error('The API returned an invalid list.');
        return data;
    }

    async function initialize() {
        reset();
        const controller = new AbortController();
        shopRequest = controller;
        try {
            if (session.preview) {
                shops.value = [{ id: 901, name: 'Somali Barber', slug: 'somali-barber', role: session.user.demoRole }];
                sample = previewAppointments();
            } else {
                const { data } = await api.get('/shops', bearer(session.token, controller.signal));
                if (controller.signal.aborted) return;
                shops.value = list(data);
            }
            shopId.value = shops.value[0]?.id ?? null;
            if (shopId.value !== null) await refresh();
        } catch (error) {
            if (controller.signal.aborted) return;
            if (error.response?.status === 401) session.clear();
            else shopError.value = apiMessage(error);
        } finally {
            if (!controller.signal.aborted) ready.value = true;
        }
    }

    async function selectShop(id) {
        shopId.value = Number(id);
        appointments.value = [];
        team.value = [];
        page.value = 1;
        hasNextPage.value = false;
        await refresh();
    }

    async function refresh(nextPage = page.value) {
        if (!shop.value) return;
        request?.abort();
        const controller = new AbortController();
        request = controller;
        const id = shopId.value;
        loading.value = true;
        appointmentError.value = '';
        teamError.value = '';

        try {
            if (session.preview) {
                appointments.value = sample
                    .filter(item => isOwner.value || item.barber_id === session.user.id)
                    .sort((a, b) => a.starts_at.localeCompare(b.starts_at));
                team.value = isOwner.value ? demoTeam : [];
                return;
            }

            const config = bearer(session.token, controller.signal);
            const [calendar, members] = await Promise.allSettled([
                api.get('/shops/' + id + '/appointments', { ...config, params: { page: nextPage } }),
                isOwner.value ? api.get('/shops/' + id + '/team', config) : Promise.resolve({ data: { data: [] } }),
            ]);

            if (controller.signal.aborted) return;

            if ([calendar, members].some(result => result.status === 'rejected' && result.reason.response?.status === 401)) {
                session.clear();
                return;
            }

            if (calendar.status === 'fulfilled') {
                appointments.value = list(calendar.value.data);
                hasNextPage.value = Boolean(calendar.value.data.next_page_url);
                page.value = calendar.value.data.current_page ?? nextPage;
            } else {
                appointmentError.value = apiMessage(calendar.reason);
            }

            if (members.status === 'fulfilled') team.value = list(members.value.data);
            else teamError.value = apiMessage(members.reason);
        } catch (error) {
            if (!controller.signal.aborted) appointmentError.value = apiMessage(error);
        } finally {
            if (!controller.signal.aborted) loading.value = false;
        }
    }

    async function createAppointment(payload) {
        const id = shopId.value;
        if (!isOwner.value) throw new Error('Only the shop owner can create bookings.');

        if (session.preview) {
            sample.push({ id: Date.now(), ...payload, status: 'confirmed' });
        } else {
            await api.post('/shops/' + id + '/appointments', payload, bearer(session.token));
        }

        if (shopId.value === id) await refresh(1);
    }

    async function updateStatus(booking, status) {
        const id = shopId.value;
        const current = appointments.value.find(item => item.id === booking.id);
        if (!current || shop.value?.role !== 'barber' || current.barber_id !== session.user.id
            || !transitions[current.status]?.includes(status)) {
            throw new Error('This status change is unavailable.');
        }

        if (session.preview) {
            current.status = status;
        } else {
            await api.patch('/shops/' + id + '/appointments/' + booking.id + '/status', { status }, bearer(session.token));
        }

        if (shopId.value === id) await refresh();
    }

    return {
        shops, shop, shopId, isOwner, appointments, team, loading, ready, shopError, appointmentError,
        teamError, page, hasNextPage, initialize, selectShop, refresh, reset, createAppointment, updateStatus,
    };
});
