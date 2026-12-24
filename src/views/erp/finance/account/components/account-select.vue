<!-- 结算账户选择器：停用账户置底并禁选，新增时可按需选中默认账户 -->
<script lang="ts" setup>
import type { ErpAccountRespVO } from '@/api/erp/finance/account'

import { useFormDisabled } from 'element-plus'

import { getSimpleAccountList } from '@/api/erp/finance/account'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'ErpAccountSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    autoSelect?: boolean // 选项首次加载完成时值仍为空、未被改动过且控件可用，选中唯一的默认结算账户
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    autoSelect: false,
    disabled: undefined,
    clearable: true,
    placeholder: '请选择结算账户'
  }
)
const emit = defineEmits<{
  change: [account: ErpAccountRespVO | undefined]
}>()
const modelValue = defineModel<number>() // 结算账户编号

const accountList = ref<(ErpAccountRespVO & { disabled: boolean })[]>([])
const modelChanged = ref(false) // 挂载后值是否被改动过（含清空、回填），改动后不再补默认账户
const selectDisabled = useFormDisabled() // 合并自身与所在表单的禁用状态

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    accountList.value.find((item) => item.id === value)
  )
}

/** 加载结算账户选项，按需选中默认账户 */
async function loadAccountList() {
  accountList.value = buildStatusOptions(await getSimpleAccountList())
  if (!props.autoSelect || selectDisabled.value || modelChanged.value || modelValue.value != null) {
    return
  }
  // 只从可用账户中取默认账户，不唯一时不选
  const defaultList = accountList.value.filter((item) => item.defaultStatus && !item.disabled)
  if (defaultList.length !== 1) {
    return
  }
  const account = defaultList[0]
  modelValue.value = account.id
  emit('change', account)
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return accountList.value.find((item) => item.id === id)?.name ?? ''
}

watch(modelValue, () => {
  modelChanged.value = true
})

/** 初始化 */
onMounted(loadAccountList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :disabled="disabled"
    :clearable="clearable"
    :placeholder="placeholder"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in accountList"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
