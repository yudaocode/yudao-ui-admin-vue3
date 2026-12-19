<!-- 颜色输入框 -->
<script setup lang="ts">
import { PREDEFINE_COLORS } from '@/utils/color'

defineOptions({ name: 'ColorInput' })

const props = withDefaults(
  defineProps<{
    modelValue?: string
  }>(),
  {
    modelValue: ''
  }
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const color = computed({
  get: () => props.modelValue,
  set: (val: string) => {
    emit('update:modelValue', val)
  }
})
</script>

<template>
  <el-input v-model="color">
    <template #prepend>
      <el-color-picker v-model="color" :predefine="PREDEFINE_COLORS" />
    </template>
  </el-input>
</template>

<style scoped lang="scss">
:deep(.el-input-group__prepend) {
  padding: 0;
}
</style>
