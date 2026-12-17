<!-- AI 消息渠道选择器 -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '@/api/ai1/channel'

import { getSimpleChannelList } from '@/api/ai1/channel'

defineOptions({ name: 'AiChannelSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择消息渠道'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<AiChannelRespVO[]>([]) // 当前用户可用的消息渠道：自己的、已启用的
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleChannelList()
})
</script>

<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id!" />
  </el-select>
</template>
