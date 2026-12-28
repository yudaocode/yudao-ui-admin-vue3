<script lang="ts" setup>
import { getSimpleDeptList } from '@/api/system/dept'
import { isIdType, parseId } from '@/utils'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'DeptSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    multiple?: boolean
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    multiple: false,
    disabled: false,
    clearable: true,
    filterable: true,
    placeholder: '请选择部门'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const deptTree = ref<Tree[]>([])
const loading = ref(false)

/** 选中变化 */
function handleChange(value: unknown) {
  if (Array.isArray(value)) {
    emit('update:modelValue', value.map(parseId).filter(isIdType))
    return
  }
  emit('update:modelValue', parseId(value))
}

/** 加载部门树 */
async function loadDeptTree() {
  loading.value = true
  try {
    deptTree.value = handleTree(await getSimpleDeptList())
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => findNode<Tree>(deptTree.value, (node: Tree) => node.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(loadDeptTree)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
    :model-value="modelValue"
    :data="deptTree"
    :props="defaultProps"
    :multiple="multiple"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :loading="loading"
    :placeholder="placeholder"
    check-strictly
    node-key="id"
    :render-after-expand="false"
    @update:model-value="handleChange"
  />
</template>
