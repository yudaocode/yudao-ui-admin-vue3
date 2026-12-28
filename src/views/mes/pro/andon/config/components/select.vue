<!-- 安灯配置选择器：纯下拉，前端过滤（支持 reason），选中后可获取完整配置 -->
<script lang="ts" setup>
import type { MesProAndonConfigRespVO } from '@/api/mes/pro/andon/config'

import { getAndonConfigList } from '@/api/mes/pro/andon/config'
import { DICT_TYPE } from '@/utils/constants'

defineOptions({ name: 'AndonConfigSelect' })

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
    placeholder: '请选择呼叫原因'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesProAndonConfigRespVO | undefined]
}>()

const allList = ref<MesProAndonConfigRespVO[]>([])
const filteredList = ref<MesProAndonConfigRespVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 前端过滤（reason） */
function handleFilter(query: string) {
  if (!query) {
    filteredList.value = allList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = allList.value.filter((item) => item.reason?.toLowerCase().includes(keyword))
}

/** 选中变化 */
function handleChange(val: number | undefined) {
  const item = allList.value.find((o) => o.id === val)
  emit('change', item)
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return allList.value.find((item) => item.id === id)?.reason ?? ''
}

/** 加载配置列表 */
onMounted(async () => {
  allList.value = await getAndonConfigList()
  filteredList.value = allList.value
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    filterable
    :filter-method="handleFilter"
    class="!w-1/1"
    @change="handleChange"
  >
    <ElOption v-for="item in filteredList" :key="item.id" :label="item.reason" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.reason }}</span>
        <DictTag :type="DICT_TYPE.MES_PRO_ANDON_LEVEL" :value="item.level!" />
      </div>
    </ElOption>
  </ElSelect>
</template>
