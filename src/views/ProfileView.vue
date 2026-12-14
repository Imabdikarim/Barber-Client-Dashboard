<script setup>
import { computed, reactive, ref } from 'vue';
import { api, apiMessage, bearer, expectObject } from '../api';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const session = useSessionStore();
const workspace = useWorkspaceStore();
const role = computed(() => workspace.isOwner ? 'Shop owner' : 'Barber');

const form = reactive({
    email: session.user.email ?? '',
    current_password: '',
    password: '',
    password_confirmation: '',
});

const saving = ref(false);
const error = ref('');
const notice = ref('');

async function save() {
    if (saving.value || session.preview) return;

    saving.value = true;
    error.value = '';
    notice.value = '';

    try {
        const { data } = await api.patch('/user', form, bearer(session.token));
        const result = expectObject(data);

        if (result.requires_sign_in) {
            session.clear();
            return;
        }

        session.user = expectObject(result.user);
        form.email = session.user.email;
        form.current_password = '';
        form.password = '';
        form.password_confirmation = '';
        notice.value = 'Profile saved.';
    } catch (failure) {
        if (failure.response?.status === 401) session.clear();
        else error.value = apiMessage(failure);
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading"><h1>Profile</h1></div>

        <form class="panel settings-panel max-w-xl" :aria-busy="saving" @submit.prevent="save">
            <div class="section-heading">
                <div><h2>{{ session.user?.name }}</h2><p>{{ workspace.shop?.name }}</p></div>
                <span class="badge" data-status="confirmed">{{ role }}</span>
            </div>

            <p v-if="session.preview" class="muted">Sign in with a staff account to edit your profile.</p>
            <fieldset v-else class="m-0 grid min-w-0 gap-4 border-0 p-0" :disabled="saving">
                <label class="field-label">
                    Email
                    <input v-model.trim="form.email" class="field" type="email" autocomplete="username" maxlength="255" required>
                </label>
                <label class="field-label">
                    Current password
                    <input v-model="form.current_password" class="field" type="password" autocomplete="current-password" required>
                </label>
                <label class="field-label">
                    New password (optional)
                    <input v-model="form.password" class="field" type="password" autocomplete="new-password" minlength="12">
                </label>
                <label v-if="form.password" class="field-label">
                    Confirm new password
                    <input v-model="form.password_confirmation" class="field" type="password" autocomplete="new-password" required>
                </label>
                <p v-if="form.password" class="muted">After changing your password, sign in again with your new password.</p>
                <p v-if="error" class="error-message" role="alert">{{ error }}</p>
                <p v-if="notice" class="success-message" role="status">{{ notice }}</p>
                <div><button class="button primary" type="submit">{{ saving ? 'Saving…' : 'Save profile' }}</button></div>
            </fieldset>
        </form>
    </section>
</template>