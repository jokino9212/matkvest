<script setup>
defineProps({
  model: { type: Object, required: true },
  actions: { type: Object, required: true },
});
</script>

<template>
  <div class="mk-footer-home-info">
    <span>© 2026 Jokino</span>
    <button id="mkFooterAbout" class="mk-footer-about-button" type="button" aria-haspopup="dialog">О проекте</button>
  </div>
  <button id="appVersionBadge" type="button" :title="model.title || null" @click="actions.activate">
    {{ model.label }}
  </button>
</template>
