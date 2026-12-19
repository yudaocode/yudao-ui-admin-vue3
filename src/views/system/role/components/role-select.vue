<!-- 系统角色选择器：纯下拉，前端过滤（支持 name / code） -->
<script lang="ts" setup>
import type { RoleRespVO } from '@/api/system/role'

import { getSimpleRoleList } from '@/api/system/role'

defineOptions({ name: 'RoleSelect' })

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
    placeholder: '请选择角色'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  change: [item: RoleRespVO | RoleRespVO[] | undefined] // 多选时是选中项的数组
}>()

const allList = ref<RoleRespVO[]>([])
const filteredList = ref<RoleRespVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 按名称或标识在前端过滤 */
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
onMounted(async () => {
  // 加载角色精简列表
  allList.value = await getSimpleRoleList()
  filteredList.value = allList.value
})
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
    <el-option v-for="item in filteredList" :key="item.id" :label="item.name" :value="item.id">
      <div class="flex items-center gap-8px">
        <span>{{ item.name }}</span>
        <el-tag v-if="item.code" size="small" type="info" class="ml-4px">
          {{ item.code }}
        </el-tag>
      </div>
    </el-option>
  </el-select>
</template>
