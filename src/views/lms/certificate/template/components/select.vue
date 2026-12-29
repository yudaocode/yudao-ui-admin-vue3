<!-- 证书模板选择器，0 表示不发证 -->
<script lang="ts" setup>
import type { LmsCertificateTemplateRespVO } from '@/api/lms/certificate/template'

import { getSimpleCertificateTemplateList } from '@/api/lms/certificate/template'
import { LMS_CERTIFICATE_TEMPLATE_NONE_OPTION } from '@/utils/constants'

defineOptions({ name: 'LmsCertificateTemplateSelect', inheritAttrs: false })

withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    placeholder?: string // 占位文字
  }>(),
  { clearable: false, placeholder: '请选择证书模板' }
)
const modelValue = defineModel<number>() // 证书模板编号，0 表示不发证

const list = ref<LmsCertificateTemplateRespVO[]>([])
const options = computed(() => [
  LMS_CERTIFICATE_TEMPLATE_NONE_OPTION,
  ...list.value.map((item) => ({ label: item.name, value: item.id }))
]) // 选项，首项为不发证

/** 获取证书模板名称，不传参时使用当前选中值 */
function format(...args: [value?: number]) {
  const target = args.length > 0 ? args[0] : modelValue.value
  return options.value.find((item) => item.value === target)?.label ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleCertificateTemplateList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :clearable="clearable"
    :placeholder="placeholder"
    filterable
    v-bind="$attrs"
  >
    <ElOption v-for="item in options" :key="item.value" :label="item.label" :value="item.value" />
  </ElSelect>
</template>
