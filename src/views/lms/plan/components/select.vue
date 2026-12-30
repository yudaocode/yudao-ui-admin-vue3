<!-- 培训计划选择器，按名称远程搜索 -->
<script lang="ts" setup>
import type { LmsPlanRespVO } from '@/api/lms/plan'

import { getPlan, getPlanPage } from '@/api/lms/plan'

defineOptions({ name: 'LmsPlanSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    placeholder?: string // 占位文字
    status?: number // 仅查询指定状态的计划
  }>(),
  { clearable: true, placeholder: '请选择培训计划', status: undefined }
)
const modelValue = defineModel<number>() // 计划编号

const loading = ref(false)
const list = ref<LmsPlanRespVO[]>([])

/** 按名称搜索计划，保留已选计划用于回显 */
async function handleSearch(name?: string) {
  loading.value = true
  try {
    const data = await getPlanPage({ pageNo: 1, pageSize: 20, name, status: props.status })
    const selected = list.value.find(
      (item) => item.id === modelValue.value && !data.list.some((plan) => plan.id === item.id)
    )
    list.value = selected ? [selected, ...data.list] : data.list
  } finally {
    loading.value = false
  }
}

/** 已选计划不在当前选项内时，补充查询用于回显 */
async function ensureSelectedOption() {
  const id = modelValue.value
  if (!id || list.value.some((item) => item.id === id)) {
    return
  }
  const plan = await getPlan(id)
  if (plan && !list.value.some((item) => item.id === plan.id)) {
    list.value.push(plan)
  }
}

/** 格式化选中值为计划名称 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  return list.value.find((item) => item.id === id)?.name ?? ''
}

/** 选中值变化时，补充回显 */
watch(modelValue, ensureSelectedOption)

/** 初始化 */
onMounted(async () => {
  await handleSearch()
  await ensureSelectedOption()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :loading="loading"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    filterable
    remote
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
