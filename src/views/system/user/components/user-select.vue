<!-- 系统用户选择器：纯下拉，前端过滤（支持 nickname），展示部门 -->
<script lang="ts" setup>
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleUserList } from '@/api/system/user'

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

const allList = ref<UserSimpleRespVO[]>([])
const filteredList = ref<UserSimpleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 加载用户选项 */
async function loadUserList() {
  allList.value = await getSimpleUserList()
  filteredList.value = allList.value
}

/** 前端过滤：匹配昵称或部门名称 */
function handleFilter(query: string) {
  if (!query) {
    filteredList.value = allList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = allList.value.filter(
    (item) =>
      item.nickname?.toLowerCase().includes(keyword) ||
      item.deptName?.toLowerCase().includes(keyword)
  )
}

/** 选中变化：回传完整选项 */
function handleChange(val: number | number[] | undefined) {
  if (Array.isArray(val)) {
    emit(
      'change',
      allList.value.filter((o) => val.includes(o.id))
    )
    return
  }
  const item = allList.value.find((o) => o.id === val)
  emit('change', item)
}

/** 初始化 */
onMounted(loadUserList)
</script>

<template>
  <el-select
    v-model="selectValue"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    :multiple="multiple"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    filterable
    :filter-method="handleFilter"
    class="!w-1/1"
    @change="handleChange"
  >
    <el-option v-for="item in filteredList" :key="item.id" :label="item.nickname" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.nickname }}</span>
        <el-tag v-if="item.deptName" size="small" type="info" class="ml-4px">
          {{ item.deptName }}
        </el-tag>
      </div>
    </el-option>
  </el-select>
</template>
