<!-- 产品下拉选择器组件 -->
<script setup lang="ts">
import type { IotProductRespVO } from '@/api/iot/product/product'

import { getSimpleProductList } from '@/api/iot/product/product'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

defineOptions({ name: 'ProductSelect' })

const props = defineProps<{
  modelValue?: number
  deviceType?: number // 设备类型过滤
  filter?: (product: IotProductRespVO) => boolean // 自定义过滤，返回 false 的产品不展示
  showProtocol?: boolean // 是否在产品名称后展示接入协议
  options?: IotProductRespVO[] // 父级已加载的产品列表，传入后（含空数组）不自查，deviceType 和 filter 不生效
}>()
const emit = defineEmits<{
  'update:modelValue': [value?: number]
  change: [value?: number]
}>()

const loading = ref(false)
const productList = ref<IotProductRespVO[]>([])
const productOptions = computed(() => props.options ?? productList.value) // 优先使用父级传入的列表

/** 处理选择变化 */
function handleChange(value?: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 加载产品列表 */
async function getProductList() {
  try {
    loading.value = true
    const res = await getSimpleProductList(props.deviceType)
    const list = res || []
    productList.value = props.filter ? list.filter(props.filter) : list
  } finally {
    loading.value = false
  }
}

/** 获取产品的显示名称 */
function getProductLabel(product: IotProductRespVO) {
  if (!props.showProtocol) {
    return product.name
  }
  // 字典没有配置该协议时，展示协议编码
  const protocolName =
    getDictLabel(DICT_TYPE.IOT_PROTOCOL_TYPE, product.protocolType) || product.protocolType
  return protocolName ? `${product.name}（${protocolName}）` : product.name
}

/** 获取已加载的产品 */
function getProduct(id?: number) {
  return productOptions.value.find((item) => item.id === id)
}

/** 格式化选中值 */
function format(value?: number) {
  const product = getProduct(arguments.length > 0 ? value : props.modelValue)
  return product ? getProductLabel(product) : ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  await getProductList()
})

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, getProduct })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    @update:model-value="handleChange"
    placeholder="请选择产品"
    filterable
    clearable
    class="w-full"
    :loading="loading"
  >
    <ElOption
      v-for="product in productOptions"
      :key="product.id"
      :label="getProductLabel(product)"
      :value="product.id"
    />
  </ElSelect>
</template>
