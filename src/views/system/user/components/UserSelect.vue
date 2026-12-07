<!-- 系统用户选择器：纯下拉，前端过滤（支持 nickname），展示部门 -->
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

<script setup lang="ts">
import * as UserApi from '@/api/system/user'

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
  change: [item: UserApi.UserSimpleRespVO | UserApi.UserSimpleRespVO[] | undefined] // 多选时是选中项的数组
}>()

const allList = ref<UserApi.UserSimpleRespVO[]>([])
const filteredList = ref<UserApi.UserSimpleRespVO[]>([])

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

/** 前端过滤（nickname + deptName） */
const handleFilter = (query: string) => {
  if (!query) {
    filteredList.value = allList.value
    return
  }
  const keyword = query.toLowerCase()
  filteredList.value = allList.value.filter(
    (item) =>
      item.nickname?.toLowerCase().includes(keyword) ||
      (item as any).deptName?.toLowerCase().includes(keyword)
  )
}

/** 选中变化 */
const handleChange = (val: number | number[] | undefined) => {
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

/** 加载用户列表 */
onMounted(async () => {
  allList.value = await UserApi.getSimpleUserList()
  filteredList.value = allList.value
})
</script>
