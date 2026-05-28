<script setup lang="ts">
import { RouterView } from 'vue-router';
</script>

<template>
  <a-layout class="layout">
    <a-layout-header :style="{ background: '#fff', padding: '24px', minHeight: '90px' }">
      <img src="/logo.png" style="max-width: 180px; width: 100%; height: auto;" />
    </a-layout-header>

    <a-layout-content :style="{ background: '#fff', padding: '24px', minHeight: '280px' }">
      <RouterView />
    </a-layout-content>
  </a-layout>
</template>