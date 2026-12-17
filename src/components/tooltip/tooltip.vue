<script lang="ts" setup>
defineOptions({ name: 'Tooltip' })

withDefaults(
  defineProps<{
    title?: string
    message?: string
    icon?: string
  }>(),
  {
    title: '',
    message: '',
    icon: 'ep:question-filled'
  }
)
</script>
<template>
  <span>{{ title }}</span>
  <ElTooltip :content="message" placement="top">
    <Icon :icon="icon" class="relative top-1px ml-1px" />
  </ElTooltip>
</template>
