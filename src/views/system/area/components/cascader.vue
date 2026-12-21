<script lang="ts" setup>
import type { CascaderNode, CascaderOption } from 'element-plus'

import { getAreaTree } from '@/api/system/area'
import { defaultProps, findPath } from '@/utils/tree'

defineOptions({ name: 'AreaCascader' })

const props = withDefaults(
  defineProps<{
    modelValue?: number // 选中的地区编号，回显时由级联按编号匹配省市区路径
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    checkStrictly?: boolean // 是否允许选中非末级地区
    showAllLevels?: boolean
    selectableLevels?: number[] // 可选中的层级（1 省、2 市、3 区），传入时自动开启 checkStrictly
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: true,
    filterable: true,
    checkStrictly: false,
    showAllLevels: true,
    placeholder: '请选择地区'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const areaTree = ref<Tree[]>([])
const loading = ref(false)

const cascaderProps = computed(() => ({
  ...defaultProps,
  // 禁用节点只有在 checkStrictly 时才能展开，否则禁用层级的下级也选不到
  checkStrictly: props.checkStrictly || !!props.selectableLevels,
  ...(props.selectableLevels
    ? {
        disabled: (_data: CascaderOption, node: CascaderNode) =>
          !props.selectableLevels?.includes(node.level)
      }
    : {}),
  emitPath: false
}))

/** 选中变化 */
function handleChange(value: unknown) {
  emit('update:modelValue', typeof value === 'number' ? value : undefined)
}

/** 加载地区树 */
async function loadAreaTree() {
  loading.value = true
  try {
    areaTree.value = await getAreaTree()
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  const path = (findPath<Tree>(areaTree.value, (node: Tree) => node.id === id) ?? []) as Tree[]
  return (props.showAllLevels ? path : path.slice(-1)).map((node) => node.name).join(' / ')
}

/** 初始化 */
onMounted(loadAreaTree)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElCascader
    v-loading="loading"
    :model-value="modelValue"
    :options="areaTree"
    :props="cascaderProps"
    :disabled="disabled"
    :clearable="clearable"
    :filterable="filterable"
    :placeholder="placeholder"
    :show-all-levels="showAllLevels"
    @update:model-value="handleChange"
  />
</template>
