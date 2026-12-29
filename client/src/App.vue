<script setup>
import LoginForm from './components/LoginForm.vue';
import OrderDashboard from './components/OrderDashboard.vue';
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();
</script>

<template>
  <header class="topbar">
    <p class="brand">Production orders</p>
    <div v-if="auth.isSignedIn" class="account">
      <span>{{ auth.username }}</span>
      <button type="button" class="button quiet on-dark" @click="auth.signOut()">Sign out</button>
    </div>
  </header>
  <OrderDashboard v-if="auth.isSignedIn" />
  <LoginForm v-else />
</template>
