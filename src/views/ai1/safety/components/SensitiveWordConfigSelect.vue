<!-- AI 敏感词配置选择器 -->
<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
  >
    <el-option v-for="item in list" :key="item.id" :label="item.name" :value="item.id!">
      <span class="float-left">{{ item.name }}</span>
      <dict-tag
        class="float-right mt-5px"
        :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION"
        :value="item.action"
      />
    </el-option>
  </el-select>
</template>
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/dict'
import { SensitiveWordConfigApi, SensitiveWordConfig } from '@/api/ai1/safety'

/** AI 敏感词配置选择器：只列出已开启的配置 */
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

const list = ref<Pick<SensitiveWordConfig, 'id' | 'name' | 'action'>[]>([]) // 敏感词配置列表
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  list.value = await SensitiveWordConfigApi.getSensitiveWordConfigSimpleList()
})
</script>
