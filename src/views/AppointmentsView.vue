<script setup>
import { computed, ref } from 'vue';
import { Plus, Search, X } from '@lucide/vue';
import { apiMessage } from '../api';
import { dateOf, statusLabels, timeOf, transitions } from '../demo';
import AppointmentTable from '../components/AppointmentTable.vue';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
const session = useSessionStore();
const search = ref('');
const filter = ref('');
const dialog = ref(null);
const booking = ref(null);
const form = ref({});
const status = ref('');
const busy = ref(false);
const error = ref('');
const notice = ref('');

const barbers = computed(() => store.team.filter(member => member.role === 'barber'));
const availableStatuses = computed(() => transitions[booking.value?.status] ?? []);
const rows = computed(() => {
    const query = search.value.trim().toLowerCase();
    return store.appointments.filter(item =>
        (!filter.value || item.status === filter.value)
        && (!query || (item.customer_name + ' ' + item.service_name).toLowerCase().includes(query)),
    );
});

function localInput(date) {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function openCreate() {
    const start = new Date();
    start.setMinutes(0, 0, 0);
    start.setHours(start.getHours() + 1);
    booking.value = null;
    form.value = {
        customer_name: '', service_name: '', barber_id: null,
        starts_at: localInput(start),
        ends_at: localInput(new Date(start.getTime() + 30 * 60_000)),
    };
    error.value = '';
    notice.value = '';
    dialog.value.showModal();
}

function openStatus(item) {
    booking.value = item;
    status.value = availableStatuses.value[0] || '';
    error.value = '';
    notice.value = '';
    dialog.value.showModal();
}

async function save() {
    busy.value = true;
    error.value = '';
    try {
        if (booking.value) {
            await store.updateStatus(booking.value, status.value);
            notice.value = 'Appointment status updated.';
        } else {
            const startsAt = new Date(form.value.starts_at);
            const endsAt = new Date(form.value.ends_at);
            if (!(endsAt > startsAt)) throw new Error('The end time must be after the start time.');

            await store.createAppointment({
                ...form.value,
                starts_at: startsAt.toISOString().replace(/\.\d{3}Z$/, 'Z'),
                ends_at: endsAt.toISOString().replace(/\.\d{3}Z$/, 'Z'),
            });
            notice.value = 'Appointment created.';
        }
        dialog.value?.close();
    } catch (failure) {
        if (failure.response?.status === 401) session.clear();
        else error.value = apiMessage(failure);
    } finally {
        busy.value = false;
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading">
            <div><h1>{{ store.isOwner ? 'Appointments' : 'My appointments' }}</h1>
            <p>{{ store.isOwner ? 'Review bookings and add phone or walk-in appointments.' : 'Review your assigned bookings and update their status.' }}</p></div>
            <button v-if="store.isOwner" class="button primary" @click="openCreate"><Plus :size="18" /> New appointment</button>
        </div>

        <p v-if="notice" class="success-message" role="status">{{ notice }}</p>

        <div class="filter-row">
            <label class="search-field"><Search :size="18" /><span class="sr-only">Search appointments on this page</span>
                <input v-model="search" type="search" placeholder="Search this page">
            </label>
            <label class="sr-only" for="appointment-filter">Filter by status</label>
            <select id="appointment-filter" v-model="filter" class="field status-filter">
                <option value="">All statuses</option>
                <option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ label }}</option>
            </select>
        </div>

        <AppointmentTable :rows="rows" full @open="openStatus" />

        <dialog ref="dialog" class="modal" aria-labelledby="appointment-dialog-title" @cancel="busy && $event.preventDefault()">
            <form class="modal-form" @submit.prevent="save">
                <div class="modal-heading">
                    <div>
                        <h2 id="appointment-dialog-title">{{ booking ? 'Update status' : 'New appointment' }}</h2>
                        <p v-if="booking">{{ booking.customer_name }} · {{ dateOf(booking.starts_at) }} at {{ timeOf(booking.starts_at) }}</p>
                        <p v-else>{{ store.shop.name }}</p>
                    </div>
                    <button type="button" class="icon-button" aria-label="Close dialog" :disabled="busy" @click="dialog.close()"><X :size="19" /></button>
                </div>

                <template v-if="booking">
                    <label v-if="availableStatuses.length" class="field-label">New status
                        <select v-model="status" class="field" required>
                            <option v-for="option in availableStatuses" :key="option" :value="option">{{ statusLabels[option] }}</option>
                        </select>
                    </label>
                    <p v-else class="muted">No further status changes are available.</p>
                </template>
                <template v-else>
                    <label class="field-label">Customer name<input v-model.trim="form.customer_name" class="field" maxlength="255" required></label>
                    <label class="field-label">Service<input v-model.trim="form.service_name" class="field" placeholder="Haircut" maxlength="255" required></label>
                    <div class="field-label"><label for="appointment-barber">Barber</label><select id="appointment-barber" v-model="form.barber_id" class="field">
                        <option :value="null">Unassigned</option>
                        <option v-for="barber in barbers" :key="barber.id" :value="barber.id">{{ barber.name }}</option>
                    </select></div>
                    <p v-if="store.teamError" class="error-message" role="alert">{{ store.teamError }}</p>
                    <div class="form-pair">
                        <label class="field-label">Starts at<input v-model="form.starts_at" class="field" type="datetime-local" required></label>
                        <label class="field-label">Ends at<input v-model="form.ends_at" class="field" type="datetime-local" required></label>
                    </div>
                </template>

                <p v-if="error" class="error-message" role="alert">{{ error }}</p>

                <div class="modal-actions">
                    <button class="button secondary" type="button" :disabled="busy" @click="dialog.close()">Close</button>
                    <button v-if="!booking || availableStatuses.length" class="button primary" type="submit" :disabled="busy">
                        {{ busy ? 'Saving…' : booking ? 'Save status' : 'Create appointment' }}
                    </button>
                </div>
            </form>
        </dialog>
    </section>
</template>
