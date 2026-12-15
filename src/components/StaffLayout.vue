<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { CalendarDays, ChevronDown, LayoutDashboard, LogOut, Menu, Moon, RefreshCw, Scissors, Settings2, Store, Sun, UserRound, Users, X } from '@lucide/vue';
import { useSessionStore } from '../stores/session';
import { useWorkspaceStore } from '../stores/workspace';
import { apiMessage } from '../api';

const session = useSessionStore();
const workspace = useWorkspaceStore();
const route = useRoute();
const router = useRouter();
const drawer = ref(false);
const signOutError = ref('');
const signingOut = ref(false);
const profileMenu = ref(null);
const profileTrigger = ref(null);
const theme = ref(localStorage.getItem('barber-staff-theme') === 'dark' ? 'dark' : 'light');
const themeLabel = computed(() => theme.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');

watch(theme, value => {
    document.documentElement.dataset.staffTheme = value;
    localStorage.setItem('barber-staff-theme', value);
}, { immediate: true });

function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark';
}

function closeProfile() {
    if (profileMenu.value) profileMenu.value.open = false;
}

function closeProfileOnEscape() {
    closeProfile();
    profileTrigger.value?.focus();
}

function closeProfileOnOutsideClick(event) {
    if (profileMenu.value?.open && !profileMenu.value.contains(event.target)) closeProfile();
}

const navigation = computed(() => [
    { name: 'overview', label: 'Overview', icon: LayoutDashboard },
    { name: 'appointments', label: 'Appointments', icon: CalendarDays },
    ...(workspace.isOwner ? [
        { name: 'team', label: 'Team', icon: Users },
        { name: 'online-bookings', label: 'Online bookings', icon: CalendarDays },
        { name: 'settings', label: 'Shop settings', icon: Settings2 },
    ] : []),
    { name: 'profile', label: 'Profile', icon: UserRound },
]);
const initials = computed(() => session.user?.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('') || 'BS');
const position = computed(() => workspace.shop?.role === 'owner' ? 'Shop owner' : workspace.shop ? 'Barber' : 'Staff');

watch(() => session.user, user => {
    if (!user) router.replace('/login');
});
watch([() => route.meta.owner, () => workspace.ready, () => workspace.isOwner], ([ownerOnly, ready, isOwner]) => {
    if (ownerOnly && ready && !isOwner) router.replace('/');
});
watch(() => route.name, () => {
    drawer.value = false;
    closeProfile();
});

async function signOut() {
    signingOut.value = true;
    signOutError.value = '';
    try {
        await session.signOut();
    } catch (failure) {
        signOutError.value = apiMessage(failure);
    } finally {
        signingOut.value = false;
    }
}

onMounted(() => {
    workspace.initialize();
    document.addEventListener('click', closeProfileOnOutsideClick);
});
onUnmounted(() => {
    document.removeEventListener('click', closeProfileOnOutsideClick);
    workspace.reset();
});
</script>

<template>
    <div class="shell" @keydown.esc="drawer = false">
        <button v-if="drawer" class="mobile-backdrop" type="button" aria-label="Close navigation" @click="drawer = false"></button>
        <aside class="sidebar" :class="{ 'sidebar-open': drawer }">
            <div class="brand">
                <div class="brand-icon"><Scissors :size="21" /></div>
                <strong>Barber Staff</strong>
                <button class="icon-button close-nav" type="button" aria-label="Close navigation" @click="drawer = false"><X :size="20" /></button>
            </div>

            <nav class="nav-list" aria-label="Staff navigation">
                <RouterLink v-for="item in navigation" :key="item.name" :to="{ name: item.name }" @click="drawer = false">
                    <component :is="item.icon" :size="19" /> {{ item.label }}
                </RouterLink>
            </nav>

            <div class="sidebar-bottom">
                <div class="shop-picker">
                    <Store :size="18" />
                    <div class="shop-picker-inner">
                        <label for="shop-select">Current shop</label>
                        <select id="shop-select" :value="workspace.shopId" :disabled="!workspace.shops.length" @change="workspace.selectShop($event.target.value)">
                            <option v-if="!workspace.shops.length" :value="null">No shop selected</option>
                            <option v-for="shop in workspace.shops" :key="shop.id" :value="shop.id">{{ shop.name }}</option>
                        </select>
                    </div>
                    <ChevronDown :size="15" aria-hidden="true" />
                </div>
            </div>
        </aside>

        <div class="workspace">
            <header class="topbar">
                <div class="flex min-w-0 items-center gap-3">
                    <button class="icon-button open-nav" type="button" aria-label="Open navigation" :aria-expanded="drawer" @click="drawer = !drawer"><Menu :size="21" /></button>
                    <div class="topbar-title">{{ navigation.find(item => route.matched.some(record => record.name === item.name))?.label || 'Workspace' }}</div>
                </div>
                <div class="topbar-actions">
                    <!-- <span class="badge topbar-status" :data-status="session.preview ? 'demo' : 'completed'">
                        {{ session.preview ? 'Demo preview' : 'Laravel API' }}
                    </span> -->
                    <!-- <button v-if="workspace.shop" class="icon-button" type="button" title="Refresh data" aria-label="Refresh data"
                            :disabled="workspace.loading" @click="workspace.refresh()">
                        <RefreshCw :size="17" :class="{ 'animate-spin': workspace.loading }" />
                    </button> -->
                    <button class="icon-button" type="button" :title="themeLabel" :aria-label="themeLabel" @click="toggleTheme">
                        <Sun v-if="theme === 'dark'" :size="18" />
                        <Moon v-else :size="18" />
                    </button>
                    <details ref="profileMenu" class="topbar-profile" @keydown.esc.stop="closeProfileOnEscape">
                        <summary ref="profileTrigger" class="profile-trigger" aria-label="My account" :title="session.user?.name">
                            <span class="avatar" aria-hidden="true">{{ initials }}</span>
                            <strong class="profile-trigger-name">{{ session.user?.name }}</strong>
                            <ChevronDown :size="14" class="profile-chevron" aria-hidden="true" />
                        </summary>
                        <div class="profile-popover">
                            <div class="profile-identity">
                                <strong>{{ session.user?.name }}</strong>
                                <span>{{ position }}</span>
                            </div>
                            <RouterLink class="profile-action" :to="{ name: 'profile' }" @click="closeProfile">
                                <UserRound :size="17" /> My profile
                            </RouterLink>
                            <button class="profile-action profile-sign-out" type="button" :disabled="signingOut" @click="signOut">
                                <LogOut :size="17" /> {{ signingOut ? 'Signing out…' : 'Sign out' }}
                            </button>
                            <p v-if="signOutError" class="error-message profile-error" role="alert">{{ signOutError }}</p>
                        </div>
                    </details>
                </div>
            </header>

            <main class="content">
                <div v-if="workspace.shopError" class="panel">
                    <p class="error-message" role="alert">{{ workspace.shopError }}</p>
                    <button class="button secondary mt-3" @click="workspace.initialize">Retry</button>
                </div>
                <p v-else-if="!workspace.ready" class="panel muted" role="status">Loading your shop…</p>
                <p v-else-if="!workspace.shop" class="panel muted">No active shops are assigned to this account.</p>
                <RouterView v-else-if="!route.meta.owner || workspace.isOwner" />
            </main>
        </div>
    </div>
</template>
