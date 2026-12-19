<script lang="ts" setup>
const props = defineProps<{
  modelValue?: string | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: null | string]
  input: [value: null | string]
}>()

const content = computed<string | null | undefined>({
  get: () => props.modelValue,
  set: (val: string | null) => {
    emit('update:modelValue', val)
    emit('input', val)
  }
})
</script>

<template>
  <el-input type="textarea" :rows="5" placeholder="请输入内容" v-model="content" />
</template>
