<!-- MES 车间选择器：纯下拉，前端过滤（支持 name、code），悬停 tooltip 展示详情 -->
<script lang="ts" setup>
import type { MesMdWorkshopRespVO } from '@/api/mes/md/workstation/workshop'

import { getSimpleWorkshopList } from '@/api/mes/md/workstation/workshop'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'MdWorkshopSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择车间'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesMdWorkshopRespVO | undefined]
}>()

type WorkshopOption = MesMdWorkshopRespVO & { disabled?: boolean }

const allList = ref<WorkshopOption[]>([])
const filteredList = ref<WorkshopOption[]>([])
const selectedItem = ref<MesMdWorkshopRespVO | undefined>() // 当前选中的车间对象（用于 tooltip 展示）

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 前端过滤（name + code） */
function handleFilter(query: string) {
  if (!query) {
    filteredList.value = allList.value
    return
  }
  const keyword = query.toLowerCase()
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
    // 仅在列表已加载且当前 selectedItem 不匹配时更新
    if (selectedItem.value?.id !== val && allList.value.length > 0) {
      selectedItem.value = allList.value.find((o) => o.id === val)
    }
  }
)

/** 加载车间列表 */
onMounted(async () => {
  allList.value = buildStatusOptions(await getSimpleWorkshopList())
  filteredList.value = allList.value
  // 列表加载完成后，回显 selectedItem
  if (props.modelValue != null) {
    selectedItem.value = allList.value.find((o) => o.id === props.modelValue)
  }
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTooltip :disabled="!selectedItem" placement="top" :show-after="500">
    <template #content>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>面积：{{ selectedItem.area != null ? selectedItem.area + ' ㎡' : '' }}</div>
        <div>负责人：{{ selectedItem.chargeUserName }}</div>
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
        v-for="item in filteredList"
        :key="item.id"
        :label="item.name"
        :value="item.id"
        :disabled="item.disabled"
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
