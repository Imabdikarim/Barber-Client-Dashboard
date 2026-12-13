<script setup>
import { computed } from 'vue';
import { ArrowUpRight, CalendarDays, CheckCircle2, Clock3, UsersRound } from '@lucide/vue';
import AppointmentTable from '../components/AppointmentTable.vue';
import { useWorkspaceStore } from '../stores/workspace';

const store = useWorkspaceStore();
const metrics = computed(() => [
    { label: 'Appointments shown', value: store.appointments.length, icon: CalendarDays, tone: 'green' },
    { label: 'Confirmed', value: store.appointments.filter(item => item.status === 'confirmed').length, icon: Clock3, tone: 'gold' },
    { label: 'Completed', value: store.appointments.filter(item => item.status === 'completed').length, icon: CheckCircle2, tone: 'blue' },
    ...(store.isOwner ? [{ label: 'Team members', value: store.team.length, icon: UsersRound, tone: 'purple' }] : []),
]);
const summary = computed(() => store.appointments.slice(0, 5));
</script>

<template>
    <div class="page-stack">
        <section class="overview-hero">
            <div class="hero-copy">
                <p class="hero-role">{{ store.isOwner ? 'Shop owner' : 'Barber' }}</p>
                <h1>{{ store.shop.name }}</h1>
                <p>{{ store.isOwner ? 'Your shop’s schedule and team.' : 'Your assigned appointments and their status.' }}</p>
                <RouterLink :to="{ name: 'appointments' }" class="button hero-button">View appointments <ArrowUpRight :size="17" /></RouterLink>
            </div>
            <div class="hero-decoration" aria-hidden="true"><CalendarDays :size="120" :stroke-width="1" /></div>
        </section>

        <div class="metrics">
            <article v-for="metric in metrics" :key="metric.label" class="metric-card">
                <span class="metric-icon" :data-tone="metric.tone"><component :is="metric.icon" :size="20" /></span>
                <div><p>{{ metric.label }}</p><strong>{{ metric.value }}</strong></div>
            </article>
        </div>

        <section>
            <div class="section-heading">
                <div><h2>{{ store.isOwner ? 'Shop appointments' : 'My appointments' }}</h2><p>First five appointments on this page</p></div>
                <RouterLink :to="{ name: 'appointments' }" class="text-link">Open schedule <ArrowUpRight :size="16" /></RouterLink>
            </div>
            <AppointmentTable :rows="summary" />
        </section>
    </div>
</template>
