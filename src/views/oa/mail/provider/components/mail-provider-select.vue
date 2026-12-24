<script setup lang="ts">
import type { OaMailProviderRespVO } from '@/api/oa/mail/provider'
import { getSimpleMailProviderList } from '@/api/oa/mail/provider'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'OaMailProviderSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
  }>(),
  { disabled: false, clearable: true }
)
const emit = defineEmits<{ 'update:modelValue': [value: number | undefined] }>()
const list = ref<OaMailProviderRespVO[]>([]) // 邮箱服务配置
const options = computed(() => buildStatusOptions(list.value)) // 停用项置底并禁用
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
  list.value = await getSimpleMailProviderList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 邮箱服务选择 -->
  <ElSelect
    v-model="selectValue"
    :disabled="disabled"
    :clearable="clearable"
    placeholder="请选择邮箱服务"
    filterable
    class="w-full"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
