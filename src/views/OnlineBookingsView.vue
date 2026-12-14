<script setup>
import { ref, watch } from 'vue';
import { api, apiMessage, bearer } from '../api';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const session = useSessionStore();
const workspace = useWorkspaceStore();
const settings = ref(null);
const rows = ref([]);
const email = ref('');
const error = ref('');
const notice = ref('');
const busy = ref(false);
const page = ref(1);
const hasMore = ref(false);
const reject = ref(null);
const note = ref('');
let current;

function report(failure) {
    if (failure.response?.status === 401) session.clear();
    else error.value = apiMessage(failure);
}

watch(() => workspace.shopId, async (id, _, onCleanup) => {
    settings.value = null;
    rows.value = [];
    email.value = '';
    reject.value = null;
    note.value = '';
    error.value = '';
    notice.value = '';
    busy.value = false;
    if (session.preview || id == null) return;

    const controller = new AbortController();
    current = { id, controller };
    onCleanup(() => controller.abort());

    try {
        busy.value = true;
        const { data } = await api.get('/shops/' + id + '/booking-settings', bearer(session.token, controller.signal));
        if (controller.signal.aborted) return;
        settings.value = data.data;
        await loadReviews(current, 1);
    } catch (failure) {
        if (!controller.signal.aborted) report(failure);
    } finally {
        if (!controller.signal.aborted) busy.value = false;
    }
}, { immediate: true });

async function loadReviews(context, nextPage = page.value) {
    const { data } = await api.get('/shops/' + context.id + '/booking-reviews', {
        ...bearer(session.token, context.controller.signal),
        params: { page: nextPage },
    });

    if (!context.controller.signal.aborted) {
        rows.value = data.data;
        hasMore.value = Boolean(data.next_page_url);
        page.value = nextPage;
    }
}

async function run(action) {
    if (busy.value || !current) return;
    const context = current;
    const base = '/shops/' + context.id;
    const auth = bearer(session.token, context.controller.signal);
    busy.value = true;
    error.value = '';
    notice.value = '';

    try {
        const message = await action(base, auth, context);
        if (!context.controller.signal.aborted) notice.value = message || '';
    } catch (failure) {
        if (!context.controller.signal.aborted) report(failure);
    } finally {
        if (!context.controller.signal.aborted) busy.value = false;
    }
}

function save() {
    return run(async (base, auth) => {
        await api.put(base + '/booking-settings', {
            booking_listed: settings.value.booking_listed,
            payment_instructions: settings.value.payment_instructions || null,
        }, auth);

        return 'Booking settings saved.';
    });
}

function invite() {
    return run(async (base, auth, context) => {
        await api.post(base + '/customer-invitations', { email: email.value }, auth);
        if (!context.controller.signal.aborted) email.value = '';

        return 'Customer booking link sent.';
    });
}

function review(row, action) {
    return run(async (base, auth, context) => {
        await api.patch(base + '/booking-reviews/' + row.id, { action, note: note.value || null }, auth);
        if (context.controller.signal.aborted) return;
        reject.value = null;
        note.value = '';
        await loadReviews(context);

        return 'Booking updated.';
    });
}

function receipt(row) {
    return run(async (base, auth, context) => {
        const response = await api.get(base + '/booking-reviews/' + row.id + '/receipt', { ...auth, responseType: 'blob' });
        if (context.controller.signal.aborted) return;
        const url = URL.createObjectURL(response.data);
        const link = document.createElement('a');
        link.href = url;
        link.download = /filename="?([^";]+)/.exec(response.headers['content-disposition'] ?? '')?.[1] ?? 'receipt';
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}

function format(value, timezone) {
    return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: timezone }).format(new Date(value));
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading"><h1>Online bookings</h1></div>
        <p v-if="session.preview" class="panel muted">Sign in as the owner to manage online bookings.</p>
        <p v-if="error" class="error-message" role="alert">{{ error }}</p>
        <p v-if="notice" class="success-message" role="status">{{ notice }}</p>
        <form v-if="settings" class="panel settings-panel" @submit.prevent="save">
            <div class="section-heading"><h2>Booking settings</h2></div>
            <fieldset class="m-0 grid min-w-0 gap-3 border-0 p-0" :disabled="busy">
                <label class="check-label"><input v-model="settings.booking_listed" type="checkbox"> Show in the public shop directory</label>
                <label class="field-label">
                    Payment instructions
                    <textarea v-model.trim="settings.payment_instructions" class="field" rows="4" maxlength="2000"
                              placeholder="Enter the payment provider, account number, and recipient name"></textarea>
                </label>
                <div><button class="button primary">Save booking settings</button></div>
            </fieldset>
        </form>

        <form v-if="settings" class="panel settings-panel" @submit.prevent="invite">
            <div class="section-heading"><h2>Invite a customer</h2></div>
            <label class="field-label mb-3">Booking link<input class="field" readonly :value="settings.booking_url"></label>
            <div class="inline-form">
                <label class="field-label grow">Customer email<input v-model.trim="email" class="field" type="email" required :disabled="busy"></label>
                <button class="button secondary" :disabled="busy">Send booking link</button>
            </div>
        </form>

        <section v-if="settings" class="panel settings-panel">
            <div class="section-heading">
                <h2>Payment and reschedule reviews</h2>
                <button class="button secondary" type="button" :disabled="busy" @click="run((base, auth, context) => loadReviews(context, 1))">Refresh</button>
            </div>
            <p v-if="!rows.length" class="muted">No bookings to review.</p>

            <article v-for="row in rows" :key="row.id" class="setting-row">
                <div>
                    <strong>{{ row.customer_name }} · {{ row.service }}</strong>
                    <p>{{ format(row.starts_at, row.timezone) }} · USD {{ (row.price_cents / 100).toFixed(2) }}</p>
                    <p>Payment: {{ row.payment_status }}<span v-if="row.payment_reference"> · Reference {{ row.payment_reference }}</span></p>
                    <p v-if="row.requested_start">Requested time: {{ format(row.requested_start, row.timezone) }}</p>
                    <p v-if="row.payment_note">{{ row.payment_note }}</p>
                </div>
                <div class="inline-form">
                    <button v-if="row.has_receipt" class="button secondary" type="button" :disabled="busy" @click="receipt(row)">Download receipt</button>
                    <template v-if="row.payment_status === 'submitted'">
                        <button class="button primary" type="button" :disabled="busy" @click="review(row, 'approve')">Approve payment</button>
                        <button class="button secondary" type="button" :disabled="busy" @click="reject = row.id; note = ''">Reject payment</button>
                    </template>
                    <template v-if="row.requested_start">
                        <button class="button primary" type="button" :disabled="busy" @click="review(row, 'approve_reschedule')">Approve reschedule</button>
                        <button class="button secondary" type="button" :disabled="busy" @click="review(row, 'reject_reschedule')">Decline reschedule</button>
                    </template>
                </div>
                <form v-if="reject === row.id" class="inline-form" @submit.prevent="review(row, 'reject')">
                    <label class="field-label grow">Reason<input v-model.trim="note" class="field" maxlength="400" required></label>
                    <button class="button secondary" :disabled="busy">Submit rejection</button>
                </form>
            </article>
            <div v-if="page > 1 || hasMore" class="inline-form mt-3">
                <button class="button secondary" type="button" :disabled="busy || page === 1"
                        @click="run((base, auth, context) => loadReviews(context, page - 1))">Previous</button>
                <button class="button secondary" type="button" :disabled="busy || !hasMore"
                        @click="run((base, auth, context) => loadReviews(context, page + 1))">Next</button>
            </div>
        </section>
    </section>
</template>
