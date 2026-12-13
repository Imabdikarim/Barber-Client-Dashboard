<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowRight, CalendarDays, Scissors, Store } from '@lucide/vue';
import { apiMessage } from '../api';
import { useSessionStore } from '../stores/session';

const session = useSessionStore();
const router = useRouter();
const email = ref('');
const password = ref('');
const busy = ref(false);
const error = ref('');

async function signIn() {
    busy.value = true;
    error.value = '';
    try {
        await session.signIn(email.value, password.value);
        await router.replace('/');
    } catch (failure) {
        error.value = apiMessage(failure);
    } finally {
        busy.value = false;
    }
}

function preview(role) {
    session.startPreview(role);
    router.replace('/');
}
</script>

<template>
    <main class="login-layout">
        <section class="login-brand-panel">
            <div class="brand"><div class="brand-icon"><Scissors :size="21" /></div><strong>Barber Staff</strong></div>
            <div class="login-copy">
                <div class="login-emblem" aria-hidden="true"><Scissors :size="56" :stroke-width="1.2" /></div>
                <h1>Run the shop.</h1>
                <p>Bookings, the team, and your shop’s daily schedule in one place.</p>
                <div class="login-features">
                    <span><CalendarDays :size="17" /> Appointment calendar</span>
                    <span><Store :size="17" /> Shop workspace</span>
                </div>
            </div>
        </section>

        <section class="login-content" aria-labelledby="sign-in-title">
            <div class="login-form">
                <h2 id="sign-in-title">Staff sign in</h2>
                <p class="muted">Use your shop owner or barber account.</p>
                <form class="mt-7 grid gap-4" @submit.prevent="signIn">
                    <label class="field-label">Email address<input v-model.trim="email" class="field" type="email" autocomplete="username" required></label>
                    <label class="field-label">Password<input v-model="password" class="field" type="password" autocomplete="current-password" required></label>
                    <p v-if="error" class="error-message" role="alert">{{ error }}</p>
                    <button class="button primary mt-1 w-full" type="submit" :disabled="busy">
                        {{ busy ? 'Signing in…' : 'Sign in' }} <ArrowRight :size="16" />
                    </button>
                </form>

                <div class="preview-options">
                    <p class="font-semibold">Preview with demo data</p>
                    <div class="mt-3 flex flex-wrap gap-2">
                        <button class="button secondary" :disabled="busy" @click="preview('owner')">Shop owner preview</button>
                        <button class="button secondary" :disabled="busy" @click="preview('barber')">Barber preview</button>
                    </div>
                </div>
            </div>
        </section>
    </main>
</template>
