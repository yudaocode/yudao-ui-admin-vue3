<!-- 系统用户选择器：纯下拉，前端过滤（支持 nickname），展示部门 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleUser, getSimpleUserList } from '@/api/system/user'

defineOptions({ name: 'UserSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 多选时是编号数组
    multiple?: boolean // 是否多选，默认单选
    disabled?: boolean
    clearable?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    placeholder: '请选择用户'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [item: UserSimpleRespVO | UserSimpleRespVO[] | undefined] // 多选时是选中项的数组
}>()

const loading = ref(false)
const allList = ref<UserSimpleRespVO[]>([])
const historyList = ref<UserSimpleRespVO[]>([]) // 不在精简列表里的已选用户（如已停用），只用于回显
const requestedIds = new Set<number>() // 已补查过的用户编号，避免重复请求
const keyword = ref('')
const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})
const selectedIds = computed(() => {
  const value = props.modelValue
  if (value == null) {
    return []
  }
  return Array.isArray(value) ? value : [value]
})
const historyOptions = computed(() =>
  filterByKeyword(historyList.value.filter((item) => selectedIds.value.includes(item.id)))
) // 只展示当前仍选中的历史用户，取消后不能再选
const userOptions = computed(() => filterByKeyword(allList.value))

/** 前端过滤：匹配昵称或部门名称 */
function filterByKeyword(list: UserSimpleRespVO[]) {
  if (!keyword.value) {
    return list
  }
  const value = keyword.value.toLowerCase()
  return list.filter(
    (item) =>
      item.nickname?.toLowerCase().includes(value) || item.deptName?.toLowerCase().includes(value)
  )
}

/** 加载用户选项 */
async function loadUserList() {
  loading.value = true
  try {
    allList.value = await getSimpleUserList()
  } finally {
    loading.value = false
  }
  await loadHistoryUsers()
}

/** 补查不在精简列表里的已选用户，支持已停用用户回显 */
async function loadHistoryUsers() {
  const ids = selectedIds.value.filter(
    (id) => !requestedIds.has(id) && !allList.value.some((item) => item.id === id)
  )
  if (ids.length === 0) {
    return
  }
  ids.forEach((id) => requestedIds.add(id))
  const users = await Promise.all(ids.map((id) => getSimpleUser(id)))
  historyList.value.push(
    ...users.filter((user): user is UserSimpleRespVO => !!user && ids.includes(user.id))
  )
}

/** 记录过滤关键字 */
function handleFilter(query: string) {
  keyword.value = query
}

/** 选中变化：回传完整选项 */
function handleChange(val: number | number[] | undefined) {
  const list = [...allList.value, ...historyList.value]
  if (Array.isArray(val)) {
    emit(
      'change',
      list.filter((o) => val.includes(o.id))
    )
    return
  }
  const item = list.find((o) => o.id === val)
  emit('change', item)
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  const list = [...allList.value, ...historyList.value]
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.find((item) => item.id === id)?.nickname)
    .filter(Boolean)
    .join('、')
}

watch(selectedIds, async () => {
  // 精简列表加载完成后会统一补查
  if (loading.value) {
    return
  }
  await loadHistoryUsers()
})

/** 初始化 */
onMounted(loadUserList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    :multiple="multiple"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :loading="loading"
    filterable
    :filter-method="handleFilter"
    class="!w-1/1"
    @change="handleChange"
  >
    <ElOption v-for="item in historyOptions" :key="item.id" :label="item.nickname" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.nickname }}</span>
        <ElTag v-if="item.deptName" size="small" type="info" class="ml-4px">
          {{ item.deptName }}
        </ElTag>
        <ElTag size="small" type="warning">已停用</ElTag>
      </div>
    </ElOption>
    <ElOption v-for="item in userOptions" :key="item.id" :label="item.nickname" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.nickname }}</span>
        <ElTag v-if="item.deptName" size="small" type="info" class="ml-4px">
          {{ item.deptName }}
        </ElTag>
      </div>
    </ElOption>
  </ElSelect>
</template>
