<!-- CRM 商机状态组选择器：父级已加载列表时通过 options 共用 -->
<script lang="ts" setup>
import type { CrmBusinessStatusRespVO } from '@/api/crm/business/status'

import { getSimpleBusinessStatusTypeList } from '@/api/crm/business/status'

defineOptions({ name: 'CrmBusinessStatusTypeSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    options?: CrmBusinessStatusRespVO[] // 父级已加载的状态组列表，传入（含空数组）时不再自行请求
    placeholder?: string
  }>(),
  {
    options: undefined,
    placeholder: '请选择商机状态组'
  }
)
const modelValue = defineModel<number>() // 商机状态组编号

const list = ref<CrmBusinessStatusRespVO[]>([])
const statusTypeOptions = computed(() => props.options ?? list.value)

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return statusTypeOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  list.value = await getSimpleBusinessStatusTypeList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder">
    <ElOption
      v-for="item in statusTypeOptions"
      :key="item.id"
      :label="item.name"
      :value="item.id!"
    />
  </ElSelect>
</template>
