<script setup lang="ts">
const { label } = defineProps({
  label: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: false
  }
})
</script>

<template>
  <div class="inline after:content-[':']">
    <Icon :icon="icon" v-if="icon" class="align-middle" :size="18" />
    {{ label }}
  </div>
</template>
