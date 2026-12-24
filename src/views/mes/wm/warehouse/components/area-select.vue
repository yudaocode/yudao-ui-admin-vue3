<!-- MES 库位选择器：纯下拉，前端过滤（支持 name、code），支持按库区筛选，悬停 tooltip 展示详情 -->
<script lang="ts" setup>
import type { MesWmWarehouseAreaRespVO } from '@/api/mes/wm/warehouse/area'

import { getSimpleWarehouseAreaList } from '@/api/mes/wm/warehouse/area'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'WmWarehouseAreaSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    locationId?: number
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择库位'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesWmWarehouseAreaRespVO | undefined]
}>()

const allList = ref<MesWmWarehouseAreaRespVO[]>([])
const filteredList = ref<MesWmWarehouseAreaRespVO[]>([])
const areaOptions = computed(() => buildStatusOptions(filteredList.value)) // 下拉选项，停用项置底并禁用
const filterQuery = ref('')
const selectedItem = ref<MesWmWarehouseAreaRespVO | undefined>() // 当前选中的库位对象（用于 tooltip 展示）

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 前端过滤（name + code） */
function handleFilter(query: string) {
  filterQuery.value = query
  applyFilter()
}

/** 应用过滤 */
function applyFilter() {
  if (!filterQuery.value) {
    filteredList.value = allList.value
    return
  }
  const keyword = filterQuery.value.toLowerCase()
  filteredList.value = allList.value.filter(
    (item) =>
      item.name?.toLowerCase().includes(keyword) || item.code?.toLowerCase().includes(keyword)
  )
}

/** 选中变化 */
function handleChange(val: number | undefined) {
  const item = allList.value.find((o) => o.id === val)
  selectedItem.value = item
  emit('change', item)
}

/** 加载库位列表 */
async function loadList() {
  allList.value = await getSimpleWarehouseAreaList(props.locationId)
  applyFilter()
  // 列表加载完成后，回显 selectedItem
  if (props.modelValue != null) {
    selectedItem.value = allList.value.find((o) => o.id === props.modelValue)
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return allList.value.find((item) => item.id === id)?.name ?? ''
}

watch(
  () => props.modelValue,
  (val) => {
    if (val == null) {
      selectedItem.value = undefined
      return
    }
    if (selectedItem.value?.id !== val && allList.value.length > 0) {
      selectedItem.value = allList.value.find((o) => o.id === val)
    }
  }
)

watch(
  () => props.locationId,
  async () => {
    await loadList()
  }
)

/** 初始化 */
onMounted(loadList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTooltip :disabled="!selectedItem" placement="top" :show-after="500">
    <template #content>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>所属仓库：{{ selectedItem.warehouseName }}</div>
        <div>所属库区：{{ selectedItem.locationName }}</div>
      </div>
    </template>
    <ElSelect
      v-bind="$attrs"
      v-model="selectValue"
      :placeholder="placeholder"
      :disabled="disabled"
      :clearable="clearable"
      filterable
      :filter-method="handleFilter"
      class="!w-1/1"
      @change="handleChange"
    >
      <ElOption
        v-for="item in areaOptions"
        :key="item.id"
        :disabled="item.disabled"
        :label="item.name"
        :value="item.id"
      >
        <div class="flex items-center gap-8px">
          <span>{{ item.name }}</span>
          <ElTag v-if="item.code" size="small" type="info" class="ml-4px">
            编号: {{ item.code }}
          </ElTag>
        </div>
      </ElOption>
    </ElSelect>
  </ElTooltip>
</template>
