<script setup>
import { ref, watch } from 'vue';
import {
    UserPlus,
    UsersRound,
    Copy,
    Check,
    MessageCircle,
} from '@lucide/vue';
import { api, apiMessage, bearer } from '../api';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
const session = useSessionStore();

const inviteOpen = ref(false);
const email = ref('');
const phone = ref('');
const sending = ref(false);
const error = ref('');
const notice = ref('');
const inviteUrl = ref('');
const whatsappUrl = ref('');
const copied = ref(false);

function resetInvite() {
    email.value = '';
    phone.value = '';
    error.value = '';
    notice.value = '';
    inviteUrl.value = '';
    whatsappUrl.value = '';
    copied.value = false;
}

function toggleInvite() {
    if (sending.value) return;

    resetInvite();
    inviteOpen.value = !inviteOpen.value;
}

watch(() => store.shopId, () => {
    inviteOpen.value = false;
    resetInvite();
});

async function invite() {
    if (sending.value || !store.isOwner || session.preview) return;

    const shopId = store.shopId;

    sending.value = true;
    error.value = '';
    notice.value = '';
    inviteUrl.value = '';
    whatsappUrl.value = '';
    copied.value = false;

    try {
        const response = await api.post(
            '/shops/' + shopId + '/barber-invitations',
            {
                email: email.value,
                phone: phone.value || null,
            },
            bearer(session.token)
        );

        if (store.shopId !== shopId) return;

        const data = response.data;

        if (!data.invite_url || !data.whatsapp_url) {
            error.value = 'The server did not return the invitation links.';
            return;
        }

        inviteUrl.value = data.invite_url;
        whatsappUrl.value = data.whatsapp_url;

        notice.value = 'Invitation created successfully.';
    } catch (failure) {
        if (failure.response?.status === 401) {
            session.clear();
        } else if (store.shopId === shopId) {
            error.value = apiMessage(failure);
        }
    } finally {
        sending.value = false;
    }
}

async function copyInvite() {
    if (!inviteUrl.value) return;

    const link = inviteUrl.value;

    try {
        await navigator.clipboard.writeText(link);

        if (inviteUrl.value !== link) return;

        copied.value = true;
        error.value = '';
    } catch {
        error.value = 'Unable to copy automatically. Please copy the link manually.';
    }
}
</script>

<template>
    <section class="page-stack">
        <div class="page-heading">
            <div>
                <h1>Team</h1>
                <p>People attached to {{ store.shop.name }}.</p>
            </div>

            <button
                v-if="store.isOwner && !session.preview"
                class="button primary"
                type="button"
                :aria-expanded="inviteOpen"
                :disabled="sending"
                @click="toggleInvite"
            >
                <UserPlus :size="18" />
                {{ inviteOpen ? 'Close invitation' : 'Invite barber' }}
            </button>
        </div>

        <form
            v-if="inviteOpen && store.isOwner && !session.preview"
            class="panel settings-panel"
            :aria-busy="sending"
            @submit.prevent="invite"
        >
            <div v-if="!inviteUrl" class="invite-fields">
                <label class="field-label grow">
                    Barber email

                    <input
                        v-model.trim="email"
                        class="field"
                        type="email"
                        placeholder="barber@example.com"
                        maxlength="255"
                        required
                        :disabled="sending"
                    >
                </label>

                <label class="field-label grow">
                    WhatsApp number (optional)

                    <input
                        v-model.trim="phone"
                        class="field"
                        type="tel"
                        placeholder="+252 61XXXXXXX"
                        pattern="\+?[1-9][0-9]{7,14}"
                        maxlength="16"
                        :disabled="sending"
                    >
                </label>

                <button
                    class="button primary"
                    type="submit"
                    :disabled="sending"
                >
                    <UserPlus :size="18" />

                    {{ sending ? 'Generating…' : 'Generate invitation' }}
                </button>
            </div>

            <div v-else class="invite-result">
                <div class="invite-success">
                    <Check :size="20" />

                    <div>
                        <strong>{{ notice }}</strong>

                        <p>
                            Share the invitation with {{ email }}.
                            The link expires in 48 hours.
                        </p>
                    </div>
                </div>

                <label class="field-label">
                    Invitation link

                    <input
                        class="field invite-link"
                        type="text"
                        :value="inviteUrl"
                        readonly
                        @focus="$event.target.select()"
                    >
                </label>

                <div class="invite-actions">
                    <a
                        class="button whatsapp-button"
                        :href="whatsappUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <MessageCircle :size="18" />
                        Send via WhatsApp
                    </a>

                    <button
                        class="button copy-button"
                        type="button"
                        @click="copyInvite"
                    >
                        <Check v-if="copied" :size="18" />
                        <Copy v-else :size="18" />

                        {{ copied ? 'Link copied!' : 'Copy invitation link' }}
                    </button>
                </div>

                <p class="muted invite-description">
                    The barber will appear in your team after accepting
                    the invitation and completing registration.
                </p>

                <button
                    class="button another-invite"
                    type="button"
                    @click="resetInvite"
                >
                    <UserPlus :size="16" />
                    Invite another barber
                </button>
            </div>

            <p
                v-if="error"
                class="error-message mt-3"
                role="alert"
            >
                {{ error }}
            </p>
        </form>

        <div v-if="store.teamError" class="panel">
            <p class="error-message" role="alert">
                {{ store.teamError }}
            </p>
        </div>

        <p
            v-else-if="store.loading && !store.team.length"
            class="panel muted"
            role="status"
        >
            Loading team…
        </p>

        <div
            v-else-if="!store.team.length"
            class="panel empty-state"
        >
            <UsersRound :size="28" />
            No team members found
        </div>

        <div v-else class="table-panel table-scroll">
            <table>
                <thead>
                    <tr>
                        <th>Name</th>
                        <th>Shop role</th>
                    </tr>
                </thead>

                <tbody>
                    <tr
                        v-for="member in store.team"
                        :key="member.id"
                    >
                        <th scope="row">
                            {{ member.name }}
                        </th>

                        <td>
                            <span
                                class="badge"
                                :data-status="
                                    member.role === 'owner'
                                        ? 'completed'
                                        : 'confirmed'
                                "
                            >
                                {{
                                    member.role === 'owner'
                                        ? 'Shop owner'
                                        : 'Barber'
                                }}
                            </span>
                        </td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</template>

<style scoped>
.invite-fields {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
}

.invite-fields .field-label {
    flex: 1;
    min-width: 200px;
}

.invite-fields .button {
    white-space: nowrap;
}

.invite-result {
    display: flex;
    flex-direction: column;
    gap: 18px;
}

.invite-success {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 16px;
    border: 1px solid rgba(22, 163, 74, 0.25);
    background: rgba(22, 163, 74, 0.08);
    border-radius: 10px;
    color: #16a34a;
}

.invite-success svg {
    flex-shrink: 0;
    margin-top: 2px;
}

.invite-success strong {
    font-size: 14px;
    font-weight: 600;
}

.invite-success p {
    margin: 5px 0 0;
    font-size: 13px;
    line-height: 1.6;
}

.invite-link {
    width: 100%;
    min-width: 0;
    font-size: 13px;
}

.invite-actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
}

.whatsapp-button {
    background: #16a34a;
    border: 1px solid #16a34a;
    color: #ffffff;
    text-decoration: none;
    transition: background 0.2s ease;
}

.whatsapp-button:hover {
    background: #15803d;
    border-color: #15803d;
    color: #ffffff;
}

.copy-button {
    background: transparent;
}

.invite-description {
    font-size: 13px;
    line-height: 1.6;
    margin: 0;
}

.another-invite {
    align-self: flex-start;
    background: transparent;
}

@media (max-width: 640px) {
    .invite-fields {
        flex-direction: column;
        align-items: stretch;
    }

    .invite-fields .field-label {
        min-width: 0;
        width: 100%;
    }

    .invite-actions {
        flex-direction: column;
        align-items: stretch;
    }

    .invite-actions .button {
        justify-content: center;
        width: 100%;
    }
}
</style>