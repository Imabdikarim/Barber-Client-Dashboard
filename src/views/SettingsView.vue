<script setup>
import { computed, ref, watch } from 'vue';
import { Armchair, Clock3, Plus, Scissors, Trash2, UsersRound } from '@lucide/vue';
import { api, apiMessage, bearer, expectObject } from '../api';
import { demoTeam, sampleSettings } from '../demo';
import OpeningHoursSettings from '../components/OpeningHoursSettings.vue';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
const session = useSessionStore();
const tab = ref('hours');
const items = ref([]);
const version = ref(0);
const customBarbers = ref([]);
const loaded = ref(false);
const loading = ref(false);
const saving = ref(false);
const stale = ref(false);
const notice = ref('');
const error = ref('');
const reload = ref(0);
let request;

const tabs = [
    { key: 'hours', label: 'Opening hours', icon: Clock3 },
    { key: 'shifts', label: 'Shifts', item: 'shift', icon: UsersRound },
    { key: 'chairs', label: 'Chairs', item: 'chair', icon: Armchair },
    { key: 'services', label: 'Services', item: 'service', icon: Scissors },
];

const selected = computed(() => tabs.find(item => item.key === tab.value));
const barbers = computed(() => store.team.filter(member => member.role === 'barber'));
const weekdays = sampleSettings().hours.map(({ day }) => day);
const endpoint = computed(() => '/shops/' + store.shopId + '/settings/' + tab.value);
const previewKey = computed(() => 'barber-staff-settings-preview:' + store.shopId + ':' + tab.value);

function demoItems(section) {
    const items = sampleSettings()[section];
    if (section !== 'shifts') return items.map(({ id, ...item }) => item);

    return items.map(({ barber, day, start, end }) => ({
        barber_id: demoTeam.find(member => member.name === barber)?.id,
        day: day.toLowerCase(),
        start,
        end,
    }));
}

function apply(value) {
    const data = expectObject(value);
    if (!Array.isArray(data.items) || !Number.isInteger(data.version)) {
        throw new Error('Laravel returned invalid shop settings.');
    }

    items.value = data.items;
    customBarbers.value = data.custom_barber_ids ?? [];
    version.value = data.version;
}

function showError(failure) {
    if (failure.response?.status === 401) session.clear();
    else error.value = apiMessage(failure);
}

watch([tab, () => store.shopId, reload], async ([section, shopId], _, onCleanup) => {
    items.value = [];
    customBarbers.value = [];
    notice.value = '';
    error.value = '';
    loaded.value = false;
    loading.value = false;
    saving.value = false;
    stale.value = false;
    if (section === 'hours' || shopId == null) return;

    const controller = new AbortController();
    request = controller;
    onCleanup(() => controller.abort());
    loading.value = true;

    try {
        if (session.preview) {
            const saved = localStorage.getItem(previewKey.value);
            const preview = saved ? JSON.parse(saved) : demoItems(section);
            apply(Array.isArray(preview) ? { items: preview, version: 0 } : preview);
        } else {
            const { data } = await api.get(endpoint.value, bearer(session.token, controller.signal));
            if (controller.signal.aborted) return;
            apply(expectObject(data).data);
        }
        loaded.value = true;
    } catch (failure) {
        if (!controller.signal.aborted) showError(failure);
    } finally {
        if (!controller.signal.aborted) loading.value = false;
    }
}, { immediate: true });

function add() {
    const defaults = {
        chairs: { name: '', active: true },
        shifts: { barber_id: null, day: 'monday', mode: 'custom', start: '09:00', end: '17:00', ends_next_day: false },
        services: { name: '', minutes: 30, price: 10 },
    };
    items.value.push(defaults[tab.value]);
    notice.value = '';
}

async function save() {
    if (saving.value || stale.value) return;

    notice.value = '';
    error.value = '';
    if (tab.value === 'shifts') {
        const invalid = items.value.find(item => item.mode !== 'off' && (item.ends_next_day
            ? item.end >= item.start
            : item.end <= item.start));

        if (invalid) {
            error.value = invalid.ends_next_day
                ? 'An overnight shift must be shorter than 24 hours.'
                : 'Choose a later end time or select Ends next day.';
            return;
        }
    }

    const controller = request;
    const payload = { version: version.value, items: items.value };
    if (tab.value === 'shifts') {
        payload.custom_barber_ids = customBarbers.value.filter(id => barbers.value.some(barber => barber.id === id));
    }
    saving.value = true;

    try {
        if (session.preview) {
            localStorage.setItem(previewKey.value, JSON.stringify(payload));
            notice.value = 'Demo settings saved in this browser.';
        } else {
            const { data } = await api.put(
                endpoint.value,
                payload,
                bearer(session.token, controller.signal),
            );
            if (controller.signal.aborted) return;
            apply(expectObject(data).data);
            notice.value = selected.value.label + ' saved.';
        }
    } catch (failure) {
        if (!controller.signal.aborted) {
            stale.value = failure.response?.status === 409;
            showError(failure);
        }
    } finally {
        if (!controller.signal.aborted) saving.value = false;
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading">
            <div>
                <h1>Shop settings</h1>
                <p>Opening hours, shifts, chairs, and services for {{ store.shop.name }}.</p>
            </div>
        </div>

        <nav class="settings-tabs" aria-label="Shop settings sections">
            <button v-for="item in tabs" :key="item.key" type="button" class="button secondary"
                    :aria-pressed="tab === item.key" :disabled="saving" @click="tab = item.key">
                <component :is="item.icon" :size="17" /> {{ item.label }}
            </button>
        </nav>

        <OpeningHoursSettings v-if="tab === 'hours'" :key="store.shopId" />

        <form v-else class="panel settings-panel" :aria-busy="loading || saving" @submit.prevent="save">
            <div class="section-heading">
                <div>
                    <h2>{{ selected.label }}</h2>
                    <p v-if="session.preview">Demo settings are saved in this browser.</p>
                </div>
            </div>

            <p v-if="loading" role="status">Loading {{ selected.label.toLowerCase() }}…</p>
            <p v-if="error" class="error-message" role="alert">{{ error }}</p>
            <p v-if="notice" class="success-message" role="status">{{ notice }}</p>

            <button v-if="!loading && (!loaded || stale)" class="button secondary" type="button" @click="reload++">
                {{ stale ? 'Reload latest settings' : 'Retry' }}
            </button>

            <fieldset v-if="loaded" class="m-0 min-w-0 border-0 p-0" :disabled="saving || stale">
                <div v-if="tab === 'shifts' && barbers.length" class="mb-4">
                    <h3>Default hours</h3>
                    <p class="muted mb-2">Barbers follow shop opening hours unless their schedule is custom. Add an Off entry for a regular day off.</p>
                    <label v-for="barber in barbers" :key="barber.id" class="check-label mb-2">
                        <input v-model="customBarbers" :value="barber.id" type="checkbox">
                        Custom schedule only for {{ barber.name }}
                    </label>
                </div>
                <p v-if="!items.length" class="muted">{{ tab === 'shifts' ? 'No custom shifts or days off.' : 'No ' + selected.label.toLowerCase() + ' added yet.' }}</p>
                <p v-if="tab === 'shifts' && store.teamError" class="error-message">{{ store.teamError }}</p>
                <p v-else-if="tab === 'shifts' && !store.loading && !barbers.length" class="muted">
                    Add a barber to this shop before setting up shifts.
                </p>

                <div v-for="(item, index) in items" :key="index" class="inline-form mb-3">
                    <template v-if="tab === 'chairs'">
                        <label class="field-label grow">
                            Chair name
                            <input v-model.trim="item.name" class="field" maxlength="100" required>
                        </label>
                        <label class="check-label"><input v-model="item.active" type="checkbox"> Active</label>
                    </template>

                    <template v-else-if="tab === 'shifts'">
                        <label class="field-label grow">
                            Barber
                            <select v-model="item.barber_id" class="field" required>
                                <option :value="null" disabled>Select a barber</option>
                                <option v-if="item.barber_id && !barbers.some(barber => barber.id === Number(item.barber_id))"
                                        :value="item.barber_id" disabled>Barber #{{ item.barber_id }}</option>
                                <option v-for="barber in barbers" :key="barber.id" :value="barber.id">{{ barber.name }}</option>
                            </select>
                        </label>
                        <label class="field-label">
                            Day
                            <select v-model="item.day" class="field">
                                <option v-for="day in weekdays" :key="day" :value="day.toLowerCase()">{{ day }}</option>
                            </select>
                        </label>
                        <label class="field-label">
                            Schedule
                            <select class="field" :value="item.mode ?? 'custom'" @change="item.mode = $event.target.value">
                                <option value="custom">Custom hours</option>
                                <option value="off">Off</option>
                            </select>
                        </label>
                        <template v-if="item.mode !== 'off'">
                            <label class="field-label">Starts at<input v-model="item.start" class="field" type="time" required></label>
                            <label class="field-label">Ends at<input v-model="item.end" class="field" type="time" required></label>
                            <label class="check-label">
                                <input v-model="item.ends_next_day" type="checkbox">
                                Ends next day
                            </label>
                        </template>
                    </template>

                    <template v-else>
                        <label class="field-label grow">
                            Service name
                            <input v-model.trim="item.name" class="field" maxlength="100" required>
                        </label>
                        <label class="field-label">Minutes
                            <input v-model.number="item.minutes" class="field short-field" type="number" min="1" max="1440" required>
                        </label>
                        <label class="field-label">Price (USD)
                            <input v-model.number="item.price" class="field short-field" type="number" min="0" max="99999.99" step="0.01" required>
                        </label>
                    </template>

                    <button type="button" class="icon-button" :aria-label="'Remove ' + selected.item + ' ' + (index + 1)"
                            @click="items.splice(index, 1); notice = ''">
                        <Trash2 :size="17" />
                    </button>
                </div>

                <div class="inline-form mt-4">
                    <button type="button" class="button secondary"
                            :disabled="items.length >= 100 || (tab === 'shifts' && !barbers.length)" @click="add">
                        <Plus :size="17" /> Add {{ selected.item }}
                    </button>
                    <button class="button primary" type="submit">
                        {{ saving ? 'Saving…' : 'Save ' + selected.label.toLowerCase() }}
                    </button>
                </div>
            </fieldset>
        </form>
    </section>
</template>
