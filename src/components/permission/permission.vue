<script lang="ts" setup>
import { PropType } from 'vue'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'Permission' })

const props = defineProps({
  permission: {
    type: [String, Array] as PropType<string | string[]>,
    required: true
  } // 权限标识，如 'system:user:create'；为数组时拥有其中任一权限即可
})

const allowed = computed(() => {
  const { permission } = props
  return checkPermi(Array.isArray(permission) ? permission : [permission])
}) // 同 v-hasPermi / checkPermi：只按有效项判断，没有有效项时无权限，*:*:* 也不放行
</script>

<template>
  <slot v-if="allowed"></slot>
  <!-- 无权限时的替代内容，可选 -->
  <slot v-else name="fallback"></slot>
</template>
