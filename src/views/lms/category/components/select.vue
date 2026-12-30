<!-- 课程分类树形选择器：默认停用分类置底并禁选 -->
<script lang="ts" setup>
import type { LmsCategoryRespVO } from '@/api/lms/category'

import { getSimpleCategoryList } from '@/api/lms/category'
import { buildStatusOptions } from '@/utils/format'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'LmsCategorySelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    disableInactive?: boolean // 是否将停用分类置底并禁用
    multiple?: boolean // 是否多选
    placeholder?: string // 占位文字
    showRoot?: boolean // 是否展示「顶级分类」根节点，用于选择上级分类
    status?: number // 只查询指定状态的分类，不传时查询全部
  }>(),
  {
    clearable: true,
    disableInactive: true,
    multiple: false,
    placeholder: '请选择课程分类',
    showRoot: false,
    status: undefined
  }
)
const modelValue = defineModel<number | number[]>() // 课程分类编号，多选时为编号数组

const rootCategory = { id: 0, name: '顶级分类' }
const categoryList = ref<LmsCategoryRespVO[]>([])
const categoryTree = ref<Tree[]>([])
const treeData = computed<Tree[]>(() =>
  props.showRoot ? [{ ...rootCategory, children: categoryTree.value }] : categoryTree.value
)

/** 格式化选中值，多选时按「、」拼接分类名称 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) =>
      props.showRoot && id === rootCategory.id
        ? rootCategory.name
        : categoryList.value.find((item) => item.id === id)?.name
    )
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  const list = await getSimpleCategoryList(props.status)
  categoryList.value = list
  categoryTree.value = handleTree(props.disableInactive ? buildStatusOptions(list) : list)
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :data="treeData"
    :default-expanded-keys="showRoot ? [rootCategory.id] : []"
    :multiple="multiple"
    :placeholder="placeholder"
    :props="defaultProps"
    :render-after-expand="false"
    check-strictly
    filterable
    node-key="id"
  />
</template>
