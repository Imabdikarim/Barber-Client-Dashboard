import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import LoginView from "./views/LoginView.vue";
import StaffLayout from "./components/StaffLayout.vue";
import OverviewView from "./views/OverviewView.vue";
import AppointmentsView from "./views/AppointmentsView.vue";
import TeamView from "./views/TeamView.vue";
import SettingsView from "./views/SettingsView.vue";
import OnlineBookingsView from "./views/OnlineBookingsView.vue";
import ProfileView from "./views/ProfileView.vue";
import { useSessionStore } from "./stores/session";
import "./style.css";
import OnlineBookingsLayout from "./views/OnlineBookingsLayout.vue";

const pinia = createPinia();
const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/login", name: "login", component: LoginView },
    {
      path: "/",
      component: StaffLayout,
      meta: { staff: true },
      children: [
        { path: "", name: "overview", component: OverviewView },
        {
          path: "appointments",
          name: "appointments",
          component: AppointmentsView,
        },
        { path: "profile", name: "profile", component: ProfileView },
        {
          path: "team",
          name: "team",
          component: TeamView,
          meta: { owner: true },
        },
        {
          path: "online-bookings",
          name: "online-bookings",
          component: OnlineBookingsLayout,
          redirect: { name: "booking-reviews" },
          meta: { owner: true },
          children: [
            {
              path: "settings",
              name: "booking-settings",
              component: OnlineBookingsView,
              props: { section: "settings" },
            },
            {
              path: "invite",
              name: "booking-invite",
              component: OnlineBookingsView,
              props: { section: "invite" },
            },
            {
              path: "reviews",
              name: "booking-reviews",
              component: OnlineBookingsView,
              props: { section: "reviews" },
            },
          ],
        },
        {
          path: "settings",
          name: "settings",
          component: SettingsView,
          meta: { owner: true },
        },
      ],
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
router.beforeEach(async (to) => {
  const session = useSessionStore(pinia);
  await session.restore();
  if (to.meta.staff && !session.user) return { name: "login" };
  if (to.name === "login" && session.user) return { name: "overview" };
});
createApp(App).use(pinia).use(router).mount("#app");
