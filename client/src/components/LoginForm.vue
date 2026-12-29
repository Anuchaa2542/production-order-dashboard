<script setup>
import { ref } from 'vue';
import { useAuthStore } from '../stores/auth';

const auth = useAuthStore();
const username = ref('');
const password = ref('');
const error = ref('');
const isSubmitting = ref(false);

async function submit() {
  isSubmitting.value = true;
  error.value = '';
  try {
    await auth.signIn({ username: username.value, password: password.value });
  } catch (failure) {
    error.value = failure.message;
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <main class="login">
    <form class="panel" @submit.prevent="submit">
      <h1>Sign in</h1>
      <p v-if="error || auth.notice" class="message error" role="alert">
        {{ error || auth.notice }}
      </p>
      <div class="field">
        <label for="username">Username</label>
        <input id="username" v-model="username" autocomplete="username" required />
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          required
        />
      </div>
      <button class="button primary" :disabled="isSubmitting">
        {{ isSubmitting ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>
  </main>
</template>
