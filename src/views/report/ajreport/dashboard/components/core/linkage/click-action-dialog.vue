<!-- 图表点击动作「弹窗」：在本页弹窗里用 iframe 打开地址；地址由 useWidget 的 clickDialogUrl 给出，已限定为 http、https -->
<script lang="ts" setup>
import { Dialog } from '@/components/dialog'

defineOptions({ name: 'ClickActionDialog' })

withDefaults(
  defineProps<{
    url?: string
  }>(),
  {
    url: ''
  }
)
const emit = defineEmits(['update:url'])
</script>

<template>
  <Dialog
    :model-value="!!url"
    title="详情"
    width="70%"
    append-to-body
    @update:model-value="emit('update:url', '')"
  >
    <iframe :src="url" class="h-60vh w-full border-none"></iframe>
  </Dialog>
</template>
