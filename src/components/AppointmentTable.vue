<script setup>
import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue';
import { dateOf, statusLabels, timeOf } from '../demo';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
defineProps({
    rows: { type: Array, required: true },
    full: Boolean,
});
defineEmits(['open']);
</script>

<template>
    <div class="table-panel" :aria-busy="store.loading">
        <div v-if="store.appointmentError" class="p-5">
            <p class="error-message" role="alert">{{ store.appointmentError }}</p>
            <button class="button secondary mt-3" @click="store.refresh()">Retry</button>
        </div>
        <p v-if="store.loading && !rows.length" class="p-5 muted" role="status">Loading appointments…</p>
        <div v-else-if="!rows.length && !store.appointmentError" class="empty-state">
            <CalendarDays :size="28" />
            <p>No appointments to show</p>
        </div>
        <div v-else-if="rows.length" class="table-scroll">
            <table class="appointment-grid" role="table">
                <thead><tr><th>Customer</th><th>Service</th><th>Time</th><th v-if="store.isOwner">Barber</th><th>Status</th><th v-if="full && !store.isOwner">Actions</th></tr></thead>
                <tbody>
                    <tr v-for="item in rows" :key="item.id" role="row">
                        <th scope="row">{{ item.customer_name }}</th>
                        <td data-label="Service">{{ item.service_name }}</td>
                        <td data-label="Time"><strong>{{ timeOf(item.starts_at) }}</strong><small>{{ dateOf(item.starts_at) }}</small></td>
                        <td v-if="store.isOwner" data-label="Barber">{{ store.team.find(member => member.id === item.barber_id)?.name || (item.barber_id ? 'Assigned' : 'Unassigned') }}</td>
                        <td data-label="Status"><span class="badge" :data-status="item.status">{{ statusLabels[item.status] || item.status }}</span></td>
                        <td v-if="full && !store.isOwner" class="appointment-action"><button class="button secondary small" @click="$emit('open', item)">Update status</button></td>
                    </tr>
                </tbody>
            </table>
        </div>
        <nav v-if="full && (store.page > 1 || store.hasNextPage)" class="pager" aria-label="Appointments pagination">
            <button class="button secondary small" :disabled="store.page <= 1 || store.loading" @click="store.refresh(store.page - 1)"><ChevronLeft :size="16" /> Previous</button>
            <span>Page {{ store.page }}</span>
            <button class="button secondary small" :disabled="!store.hasNextPage || store.loading" @click="store.refresh(store.page + 1)">Next <ChevronRight :size="16" /></button>
        </nav>
    </div>
</template>
