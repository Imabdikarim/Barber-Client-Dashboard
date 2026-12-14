<script setup>
import { ref, watch } from 'vue';
import { UserPlus, UsersRound } from '@lucide/vue';
import { api, apiMessage, bearer } from '../api';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
const session = useSessionStore();
const inviteOpen = ref(false);
const email = ref('');
const sending = ref(false);
const error = ref('');
const notice = ref('');

watch(() => store.shopId, () => {
    inviteOpen.value = false;
    email.value = '';
    error.value = '';
    notice.value = '';
});

async function invite() {
    if (sending.value || !store.isOwner || session.preview) return;

    const shopId = store.shopId;
    sending.value = true;
    error.value = '';
    notice.value = '';

    try {
        await api.post('/shops/' + shopId + '/barber-invitations', { email: email.value }, bearer(session.token));
        if (store.shopId !== shopId) return;

        email.value = '';
        inviteOpen.value = false;
        notice.value = 'Invitation sent. The barber will appear here after accepting it.';
    } catch (failure) {
        if (failure.response?.status === 401) session.clear();
        else if (store.shopId === shopId) error.value = apiMessage(failure);
    } finally {
        sending.value = false;
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading">
            <div><h1>Team</h1><p>People attached to {{ store.shop.name }}.</p></div>
            <button v-if="!session.preview" class="button primary" type="button" @click="inviteOpen = !inviteOpen"
                    :aria-expanded="inviteOpen" :disabled="sending">
                <UserPlus :size="18" /> Invite barber
            </button>
        </div>

        <p v-if="notice" class="success-message" role="status">{{ notice }}</p>
        <form v-if="inviteOpen" class="panel settings-panel" :aria-busy="sending" @submit.prevent="invite">
            <div class="inline-form">
                <label class="field-label grow">
                    Barber email
                    <input v-model.trim="email" class="field" type="email" maxlength="255" required :disabled="sending">
                </label>
                <button class="button primary" type="submit" :disabled="sending">
                    {{ sending ? 'Sending…' : 'Send invite' }}
                </button>
            </div>
            <p v-if="error" class="error-message mt-3" role="alert">{{ error }}</p>
        </form>

        <div v-if="store.teamError" class="panel"><p class="error-message" role="alert">{{ store.teamError }}</p></div>
        <p v-else-if="store.loading && !store.team.length" class="panel muted" role="status">Loading team…</p>
        <div v-else-if="!store.team.length" class="panel empty-state"><UsersRound :size="28" /> No team members found</div>
        <div v-else class="table-panel table-scroll">
            <table>
                <thead><tr><th>Name</th><th>Shop role</th></tr></thead>
                <tbody>
                    <tr v-for="member in store.team" :key="member.id">
                        <th scope="row">{{ member.name }}</th>
                        <td>
                            <span class="badge" :data-status="member.role === 'owner' ? 'completed' : 'confirmed'">
                                {{ member.role === 'owner' ? 'Shop owner' : 'Barber' }}
                            </span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</template>