<script setup>
import { UsersRound } from '@lucide/vue';
import { useWorkspaceStore } from '../stores/workspace';
const store = useWorkspaceStore();
</script>

<template>
    <section class="page-stack">
        <div class="page-heading"><div><h1>Team</h1><p>People attached to {{ store.shop.name }}.</p></div></div>
        <div v-if="store.teamError" class="panel"><p class="error-message" role="alert">{{ store.teamError }}</p></div>
        <p v-else-if="store.loading && !store.team.length" class="panel muted" role="status">Loading team…</p>
        <div v-else-if="!store.team.length" class="panel empty-state"><UsersRound :size="28" />No team members found</div>
        <div v-else class="table-panel table-scroll">
            <table>
                <thead><tr><th>Name</th><th>Shop role</th></tr></thead>
                <tbody>
                    <tr v-for="member in store.team" :key="member.id">
                        <th scope="row">{{ member.name }}</th>
                        <td><span class="badge" :data-status="member.role === 'owner' ? 'completed' : 'confirmed'">{{ member.role === 'owner' ? 'Shop owner' : 'Barber' }}</span></td>
                    </tr>
                </tbody>
            </table>
        </div>
    </section>
</template>
