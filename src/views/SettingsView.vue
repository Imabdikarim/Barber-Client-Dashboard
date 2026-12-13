<script setup>
import { ref, watch } from 'vue';
import { Armchair, Clock3, Plus, Scissors, Trash2, UsersRound } from '@lucide/vue';
import { sampleSettings } from '../demo';
import { useWorkspaceStore } from '../stores/workspace';
import { useSessionStore } from '../stores/session';

const store = useWorkspaceStore();
const session = useSessionStore();
const settings = ref(sampleSettings());
const tab = ref('hours');
const chairName = ref('');
const shift = ref({ barber: '', day: 'Monday', start: '09:00', end: '17:00' });
const service = ref({ name: '', minutes: 30, price: 10 });
const notice = ref('');
const error = ref('');
const tabs = [
    { key: 'hours', label: 'Opening hours', icon: Clock3 },
    { key: 'shifts', label: 'Shifts', icon: UsersRound },
    { key: 'chairs', label: 'Chairs', icon: Armchair },
    { key: 'services', label: 'Services', icon: Scissors },
];

function key() {
    return 'barber-staff-demo-settings:' + (session.preview ? 'preview:' : 'live:') + store.shopId;
}

watch(() => store.shopId, () => {
    notice.value = '';
    error.value = '';
    try {
        settings.value = { ...sampleSettings(), ...JSON.parse(localStorage.getItem(key())) };
    } catch {
        settings.value = sampleSettings();
    }
}, { immediate: true });

function addShift() {
    if (!shift.value.barber.trim() || !shift.value.start || !shift.value.end
        || shift.value.start >= shift.value.end) {
        error.value = 'Enter a barber and an end time after the start time.';
        return;
    }
    settings.value.shifts.push({ id: Date.now(), ...shift.value, barber: shift.value.barber.trim() });
    shift.value = { barber: '', day: 'Monday', start: '09:00', end: '17:00' };
    error.value = '';
    notice.value = '';
}

function addChair() {
    if (!chairName.value.trim()) return;
    settings.value.chairs.push({ id: Date.now(), name: chairName.value.trim(), active: true });
    chairName.value = '';
    notice.value = '';
}

function addService() {
    if (!service.value.name.trim()) return;
    settings.value.services.push({ id: Date.now(), ...service.value, name: service.value.name.trim() });
    service.value = { name: '', minutes: 30, price: 10 };
    notice.value = '';
}

function save() {
    notice.value = '';
    error.value = '';
    if (settings.value.hours.some(row => row.open && (!row.start || !row.end || row.start >= row.end))) {
        error.value = 'Every open day needs a closing time after its opening time.';
        return;
    }
    try {
        localStorage.setItem(key(), JSON.stringify(settings.value));
        notice.value = 'Demo settings saved in this browser.';
    } catch {
        error.value = 'This browser could not save the demo settings.';
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading"><div><h1>Shop settings</h1><p>Opening hours, shifts, chairs, and services for {{ store.shop.name }}.</p></div></div>
        <p class="demo-notice"><span class="badge" data-status="demo">Demo settings</span> Changes saved here stay in this browser and do not affect Laravel’s booking availability.</p>

        <nav class="settings-tabs" aria-label="Shop settings sections">
            <button v-for="item in tabs" :key="item.key" class="button secondary" :aria-pressed="tab === item.key" @click="tab = item.key">
                <component :is="item.icon" :size="17" /> {{ item.label }}
            </button>
        </nav>

        <div v-if="tab === 'hours'" class="panel settings-panel">
            <div class="section-heading"><div><h2>Opening hours</h2><p>Set the times you want to preview.</p></div></div>
            <div v-for="day in settings.hours" :key="day.day" class="hours-row">
                <strong>{{ day.day }}</strong>
                <label class="check-label"><input v-model="day.open" type="checkbox"> Open</label>
                <label class="field-label"><span class="sr-only">{{ day.day }} opening time</span><input v-model="day.start" class="field" type="time" :disabled="!day.open"></label>
                <label class="field-label"><span class="sr-only">{{ day.day }} closing time</span><input v-model="day.end" class="field" type="time" :disabled="!day.open"></label>
            </div>
        </div>

        <div v-else-if="tab === 'shifts'" class="panel settings-panel">
            <div class="section-heading"><div><h2>Staff shifts</h2><p>Preview working hours for individual barbers.</p></div></div>
            <div v-for="(item, index) in settings.shifts" :key="item.id" class="setting-row">
                <strong>{{ item.barber }}</strong>
                <span>{{ item.day }} · {{ item.start }}–{{ item.end }}</span>
                <button class="icon-button" :aria-label="'Remove shift for ' + item.barber" @click="settings.shifts.splice(index, 1)"><Trash2 :size="17" /></button>
            </div>
            <form class="inline-form" @submit.prevent="addShift">
                <label class="field-label grow">Barber name<input v-model="shift.barber" class="field" required maxlength="100"></label>
                <label class="field-label">Day<select v-model="shift.day" class="field">
                    <option v-for="day in settings.hours" :key="day.day">{{ day.day }}</option>
                </select></label>
                <label class="field-label">Start<input v-model="shift.start" class="field" type="time" required></label>
                <label class="field-label">End<input v-model="shift.end" class="field" type="time" required></label>
                <button class="button secondary" type="submit"><Plus :size="17" /> Add shift</button>
            </form>
        </div>

        <div v-else-if="tab === 'chairs'" class="panel settings-panel">
            <div class="section-heading"><div><h2>Chairs</h2><p>Preview the chairs available at this shop.</p></div></div>
            <div v-for="(chair, index) in settings.chairs" :key="chair.id" class="setting-row">
                <strong>{{ chair.name }}</strong>
                <label class="check-label"><input v-model="chair.active" type="checkbox"> Available</label>
                <button class="icon-button" :aria-label="'Remove ' + chair.name" @click="settings.chairs.splice(index, 1)"><Trash2 :size="17" /></button>
            </div>
            <form class="inline-form" @submit.prevent="addChair">
                <label class="field-label grow">Chair name<input v-model="chairName" class="field" required maxlength="100"></label>
                <button class="button secondary" type="submit"><Plus :size="17" /> Add chair</button>
            </form>
        </div>

        <div v-else class="panel settings-panel">
            <div class="section-heading"><div><h2>Services</h2><p>Preview service names, duration and prices in USD.</p></div></div>
            <div v-for="(item, index) in settings.services" :key="item.id" class="setting-row">
                <strong>{{ item.name }}</strong>
                <span>{{ item.minutes }} min · USD {{ item.price }}</span>
                <button class="icon-button" :aria-label="'Remove ' + item.name" @click="settings.services.splice(index, 1)"><Trash2 :size="17" /></button>
            </div>
            <form class="inline-form" @submit.prevent="addService">
                <label class="field-label grow">Service name<input v-model="service.name" class="field" required maxlength="100"></label>
                <label class="field-label">Minutes<input v-model.number="service.minutes" class="field short-field" type="number" min="1" required></label>
                <label class="field-label">USD<input v-model.number="service.price" class="field short-field" type="number" min="0" step="0.01" required></label>
                <button class="button secondary" type="submit"><Plus :size="17" /> Add service</button>
            </form>
        </div>

        <p v-if="error" class="error-message" role="alert">{{ error }}</p>
        <p v-if="notice" class="success-message" role="status">{{ notice }}</p>
        <div><button class="button primary" @click="save">Save demo settings</button></div>
    </section>
</template>
