<script setup>
import { RouterLink, RouterView } from 'vue-router';

const links = [
    { name: 'booking-settings', label: 'Booking settings' },
    { name: 'booking-invite', label: 'Invite a customer' },
    { name: 'booking-reviews', label: 'Payment and reschedule reviews' },
];
</script>

<template>
    <section class="page-stack">
        <nav class="settings-tabs" aria-label="Online bookings pages">
            <RouterLink
                v-for="link in links"
                :key="link.name"
                :to="{ name: link.name }"
                class="button secondary"
            >
                {{ link.label }}
            </RouterLink>
        </nav>

        <RouterView />
    </section>
</template>

<style scoped>
.settings-tabs a.router-link-exact-active {
    background: var(--brand, #185a40);
    border-color: var(--brand, #185a40);
    color: white;
}
</style>