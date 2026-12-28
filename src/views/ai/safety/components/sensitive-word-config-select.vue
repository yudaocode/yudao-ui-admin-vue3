<!-- AI 敏感词配置选择器：只列出已开启的配置 -->
<script lang="ts" setup>
import type { AiSensitiveWordConfigRespVO } from '@/api/ai/safety'

import { DICT_TYPE } from '@/utils/constants'
import { getSimpleSensitiveWordConfigList } from '@/api/ai/safety'

defineOptions({ name: 'AiSensitiveWordConfigSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择敏感词配置'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<AiSensitiveWordConfigRespVO[]>([]) // 已开启的敏感词配置，不含敏感词
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleSensitiveWordConfigList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id">
      <div class="flex items-center justify-between gap-8px">
        <span class="truncate">{{ item.name }}</span>
        <div class="flex shrink-0 gap-4px">
          <DictTag :type="DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY" :value="item.category" />
          <DictTag :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION" :value="item.action" />
        </div>
      </div>
    </ElOption>
  </ElSelect>
</template>
