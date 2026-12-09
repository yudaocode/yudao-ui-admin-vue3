<!-- 往来企业选择器 -->
<script lang="ts" setup>
import type { WmsMerchantRespVO } from '@/api/wms/md/merchant'

import { getSimpleMerchantList } from '@/api/wms/md/merchant'
import { CustomerMerchantTypeList, SupplierMerchantTypeList } from '@/views/wms/utils/constants'

defineOptions({ name: 'WmsMerchantSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    supplier?: boolean
    customer?: boolean
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择往来企业'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [merchant: WmsMerchantRespVO | undefined]
}>()

const merchantList = ref<WmsMerchantRespVO[]>([])
const filteredList = ref<WmsMerchantRespVO[]>([]) // 过滤后的往来企业列表

const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 加载可选往来企业列表 */
async function loadSelectableList() {
  const types = props.supplier
    ? SupplierMerchantTypeList
    : props.customer
      ? CustomerMerchantTypeList
      : undefined
  merchantList.value = await getSimpleMerchantList(types ? { types } : undefined)
  handleFilter('')
}

/** 前端过滤 */
function handleFilter(query: string) {
  if (!query) {
    filteredList.value = merchantList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = merchantList.value.filter((merchant) =>
    merchant.name?.toLowerCase().includes(keyword)
  )
}

/** 选中变化 */
function handleChange(value: number | undefined) {
  emit(
    'change',
    merchantList.value.find((merchant) => merchant.id === value)
  )
}

/** 供应商、客户开关变化时，重新加载可选列表 */
watch(
  () => [props.supplier, props.customer],
  () => loadSelectableList()
)

/** 初始化 */
onMounted(() => loadSelectableList())
</script>

<template>
  <el-select
    v-bind="$attrs"
    v-model="selectValue"
    :clearable="clearable"
    :disabled="disabled"
    :filter-method="handleFilter"
    :placeholder="placeholder"
    class="w-1/1"
    filterable
    @change="handleChange"
  >
    <el-option
      v-for="merchant in filteredList"
      :key="merchant.id!"
      :label="merchant.name"
      :value="merchant.id!"
    />
  </el-select>
</template>
