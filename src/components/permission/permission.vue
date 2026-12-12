<script lang="ts" setup>
import { PropType } from 'vue'
import { hasPermission } from '@/directives/permission/hasPermi'

defineOptions({ name: 'Permission' })

const props = defineProps({
  permission: {
    type: [String, Array] as PropType<string | string[]>,
    required: true
  } // 权限标识，如 'system:user:create'；为数组时拥有其中任一权限即可
})

const permissionList = computed(() => {
  const { permission } = props
  // 展开稀疏数组会把空位变成 undefined，使 every 也能拒绝这些无效项。
  const list = Array.isArray(permission) ? [...permission] : [permission]
  if (list.length === 0) return undefined
  const valid = list.every((item) => typeof item === 'string' && item.trim() !== '')
  return valid ? list : undefined
}) // 规范化为权限标识数组；空串、空数组或含非字符串、空串时为 undefined

const allowed = computed(() => {
  const list = unref(permissionList)
  return !!list && hasPermission(list)
}) // 同 v-hasPermi（含 *:*:*）；权限值无效时一律无权限，超级权限也不放行
</script>

<template>
  <slot v-if="allowed"></slot>
  <!-- 无权限时的替代内容，可选 -->
  <slot v-else name="fallback"></slot>
</template>
