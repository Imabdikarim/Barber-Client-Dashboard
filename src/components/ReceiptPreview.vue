<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { api, apiMessage, bearer } from '../api';
import { useSessionStore } from '../stores/session';

const props = defineProps({
    shopId: { type: [Number, String], required: true },
    appointmentId: { type: [Number, String], required: true },
});

const session = useSessionStore();
const expanded = ref(false);
const loading = ref(false);
const imageUrl = ref('');
const message = ref('');
const previewId = 'receipt-preview-' + props.appointmentId;
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
let request;

function releaseImage() {
    if (imageUrl.value) URL.revokeObjectURL(imageUrl.value);
    imageUrl.value = '';
}

function close() {
    request?.abort();
    releaseImage();
    expanded.value = false;
    loading.value = false;
    message.value = '';
}

async function toggle() {
    if (expanded.value) {
        close();
        return;
    }

    const controller = request = new AbortController();
    expanded.value = true;
    loading.value = true;
    message.value = '';

    try {
        const { data } = await api.get(
            '/shops/' + props.shopId + '/booking-reviews/' + props.appointmentId + '/receipt',
            { ...bearer(session.token, controller.signal), responseType: 'blob' },
        );

        if (controller.signal.aborted) return;

        if (imageTypes.has(data.type)) {
            imageUrl.value = URL.createObjectURL(data);
        } else {
            message.value = 'Use Download receipt to open this file.';
        }
    } catch (failure) {
        if (controller.signal.aborted) return;

        if (failure.response?.status === 401) {
            session.clear();
        } else {
            message.value = apiMessage(failure);
        }
    } finally {
        if (!controller.signal.aborted) loading.value = false;
    }
}

function unavailable() {
    releaseImage();
    message.value = 'The image could not be displayed. Use Download receipt to open the file.';
}

onBeforeUnmount(close);
</script>

<template>
    <div class="receipt-preview">
        <button class="button secondary" type="button" :aria-expanded="expanded"
                :aria-controls="previewId" @click="toggle">
            {{ expanded ? 'Hide receipt' : 'View receipt' }}
        </button>

        <div :id="previewId" v-show="expanded" class="receipt-preview-body" :aria-busy="loading">
            <p v-if="loading" class="muted" role="status">Loading receipt…</p>
            <p v-else-if="message" class="muted" role="status">{{ message }}</p>
            <img v-if="imageUrl" :src="imageUrl" alt="Customer payment receipt" @error="unavailable">
        </div>
    </div>
</template>

<style scoped>
.receipt-preview {
    grid-column: 1 / -1;
    min-width: 0;
}

.receipt-preview-body {
    margin-top: .65rem;
    padding: .75rem;
    border: 1px solid var(--line);
    border-radius: .65rem;
}

.receipt-preview-body img {
    display: block;
    max-width: 100%;
    max-height: 32rem;
    object-fit: contain;
}
</style>