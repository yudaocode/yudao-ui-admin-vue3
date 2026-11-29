<!--
  大屏设计器的快捷键帮助：列表来自 utils/shortcuts.ts 的 getShortcutHelp，与实际绑定的按键是同一份，按当前平台显示 ⌘ 或 Ctrl。
  由工具栏的「快捷键」按钮或按 ? 打开
-->
<template>
  <el-dialog
    :model-value="modelValue"
    title="快捷键"
    width="560px"
    append-to-body
    @update:model-value="(value) => emit('update:modelValue', value)"
  >
    <div class="mb-8px text-12px text-[var(--el-text-color-secondary)]">
      当前平台：{{ mac ? 'macOS（⌘ 为 Command 键）' : 'Windows / Linux' }}。
      在输入框、下拉框里输入时，除保存外的快捷键不生效。
    </div>
    <el-table :data="items" size="small" border>
      <el-table-column prop="label" label="操作" width="150" />
      <el-table-column label="按键" width="190">
        <template #default="{ row }">
          <span class="font-mono">{{ row.keys }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="note" label="说明" />
    </el-table>
  </el-dialog>
</template>

<script lang="ts" setup>
import { getShortcutHelp, isMacPlatform } from '../utils/shortcuts'

defineOptions({ name: 'AjShortcutHelp' })

defineProps({
  modelValue: Boolean
})
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const mac = isMacPlatform()
const items = getShortcutHelp(mac)
</script>
