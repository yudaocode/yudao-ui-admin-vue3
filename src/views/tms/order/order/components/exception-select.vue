<!-- TMS 异常上报可选订单选择器：按订单号远程搜索，或使用父级传入的车次订单 -->
<script lang="ts" setup>
import type { TmsOrderRespVO } from '@/api/tms/order'

import { getExceptionOrderSimpleList } from '@/api/tms/order'

/** 订单选项 */
type OrderOption = Pick<TmsOrderRespVO, 'customerName' | 'id' | 'no'>

defineOptions({ name: 'TmsOrderExceptionSelect' })
const props = withDefaults(
  defineProps<{
    options?: OrderOption[] // 父级已加载的订单，传入后不再远程搜索
    placeholder?: string
  }>(),
  { options: undefined, placeholder: '请输入订单号搜索' }
)
const emit = defineEmits<{ change: [value: number | undefined] }>()

const selectValue = defineModel<number>()

const loading = ref(false)
const list = ref<OrderOption[]>([])
const orderOptions = computed(() => props.options ?? list.value)

/** 搜索订单 */
async function handleSearch(orderNo: string) {
  loading.value = true
  try {
    list.value = await getExceptionOrderSimpleList(orderNo)
  } finally {
    loading.value = false
  }
}

/** 加载可选订单，已选订单不在其中时单独补齐 */
async function loadList() {
  if (props.options) {
    return
  }
  await handleSearch('')
  const id = selectValue.value
  if (id && !list.value.some((item) => item.id === id)) {
    list.value.push(...(await getExceptionOrderSimpleList(undefined, id)))
  }
}

/** 格式化选中值 */
function format(value?: number) {
  return orderOptions.value.find((item) => item.id === value)?.no ?? ''
}

/** 改为远程搜索时重新加载 */
watch(() => !props.options, loadList)

/** 初始化 */
onMounted(loadList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :loading="loading"
    :placeholder="placeholder"
    :remote="!options"
    :remote-method="handleSearch"
    class="w-1/1"
    clearable
    filterable
    @change="(value?: number) => emit('change', value || undefined)"
  >
    <ElOption
      v-for="item in orderOptions"
      :key="item.id"
      :label="`${item.no}（${item.customerName}）`"
      :value="item.id"
    />
  </ElSelect>
</template>
