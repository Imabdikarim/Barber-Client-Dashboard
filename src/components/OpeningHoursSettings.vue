<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { api, apiMessage, bearer, expectObject } from '../api';
import { sampleSettings } from '../demo';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const session = useSessionStore();
const workspace = useWorkspaceStore();
const timezone = ref('Africa/Mogadishu');
const configured = ref(false);
const days = ref(sampleSettings().hours.map(day => ({ ...day, open: false })));
const loading = ref(false);
const loaded = ref(false);
const saving = ref(false);
const error = ref('');
const notice = ref('');
const signal = new AbortController();
const shopId = workspace.shopId;
const endpoint = '/shops/' + shopId + '/opening-hours';
const previewKey = 'barber-staff-opening-hours-preview:' + shopId;

function setSchedule(schedule) {
    const value = expectObject(schedule);
    timezone.value = value.timezone;
    configured.value = value.configured;
    days.value = sampleSettings().hours.map(day => {
        const hours = value.days[day.day.toLowerCase()];
        return { ...day, open: Boolean(hours), start: hours?.opens_at ?? day.start, end: hours?.closes_at ?? day.end };
    });
}

async function load() {
    error.value = '';
    loading.value = true;

    try {
        if (session.preview) {
            const saved = localStorage.getItem(previewKey);
            if (saved) setSchedule(JSON.parse(saved));
            else days.value = sampleSettings().hours;
        } else {
            const { data } = await api.get(endpoint, bearer(session.token, signal.signal));
            setSchedule(expectObject(data).data);
        }
        loaded.value = true;
    } catch (failure) {
        if (!signal.signal.aborted) showError(failure);
    } finally {
        loading.value = false;
    }
}

function showError(failure) {
    if (failure.response?.status === 401) session.clear();
    else error.value = apiMessage(failure);
}

async function save() {
    error.value = '';
    notice.value = '';
    const invalid = days.value.find(day => day.open && (!day.start || !day.end || day.start >= day.end));

    if (invalid) {
        error.value = invalid.day + ' must close after it opens.';
        return;
    }

    const payload = {
        timezone: timezone.value,
        days: Object.fromEntries(days.value.map(day => [
            day.day.toLowerCase(),
            day.open ? { opens_at: day.start, closes_at: day.end } : null,
        ])),
    };
    saving.value = true;

    try {
        if (session.preview) {
            localStorage.setItem(previewKey, JSON.stringify({ ...payload, configured: true }));
            configured.value = true;
            notice.value = 'Demo opening hours saved in this browser.';
        } else {
            const { data } = await api.put(endpoint, payload, bearer(session.token, signal.signal));
            setSchedule(expectObject(data).data);
            notice.value = 'Opening hours saved.';
        }
    } catch (failure) {
        if (!signal.signal.aborted) showError(failure);
    } finally {
        saving.value = false;
    }
}

onMounted(load);
onUnmounted(() => signal.abort());
</script>

<template>
    <form class="panel settings-panel" aria-label="Opening hours" :aria-busy="loading || saving" @submit.prevent="save">
        <div class="section-heading">
            <div>
                <h2>Opening hours</h2>
                <p v-if="session.preview">Demo hours are saved in this browser.</p>
                <p v-else-if="configured">New appointments follow these hours in the shop’s time zone.</p>
                <p v-else>Save a weekly schedule to apply it to new appointments.</p>
            </div>
            <span class="badge" :data-status="session.preview ? 'demo' : configured ? 'completed' : 'confirmed'">
                {{ session.preview ? 'Demo' : configured ? 'Configured' : 'Not set' }}
            </span>
        </div>

        <p v-if="loading" class="muted" role="status">Loading opening hours…</p>
        <p v-if="error" class="error-message mb-3" role="alert">{{ error }}</p>
        <button v-if="!loaded && !loading" class="button secondary" type="button" @click="load">Retry</button>

        <fieldset v-if="loaded" class="m-0 min-w-0 border-0 p-0" :disabled="saving">
            <label class="field-label mb-3 max-w-sm">
                Shop time zone
                <input v-model.trim="timezone" class="field" list="shop-time-zone-options" placeholder="Africa/Mogadishu" required>
            </label>
            <datalist id="shop-time-zone-options">
                <option value="Africa/Mogadishu"></option>
                <option value="Africa/Nairobi"></option>
                <option value="UTC"></option>
            </datalist>

            <div v-for="day in days" :key="day.day" class="hours-row">
                <strong>{{ day.day }}</strong>
                <label class="check-label">
                    <input v-model="day.open" type="checkbox" :aria-label="day.day + ' open'">
                    {{ day.open ? 'Open' : 'Closed' }}
                </label>
                <label class="field-label">
                    <span class="sr-only">{{ day.day }} opening time</span>
                    <input v-model="day.start" class="field" type="time" :disabled="!day.open" :required="day.open">
                </label>
                <label class="field-label">
                    <span class="sr-only">{{ day.day }} closing time</span>
                    <input v-model="day.end" class="field" type="time" :disabled="!day.open" :required="day.open">
                </label>
            </div>

            <p v-if="notice" class="success-message mt-4" role="status">{{ notice }}</p>
            <button class="button primary mt-4" type="submit" :disabled="saving">
                {{ saving ? 'Saving…' : 'Save opening hours' }}
            </button>
        </fieldset>
    </form>
</template>