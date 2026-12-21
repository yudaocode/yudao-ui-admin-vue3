<!-- 系统菜单树选择器：单选上级菜单，可选「主类目」根节点（id = 0）；placeholder / clearable / disabled 等透传给 el-tree-select -->
<script lang="ts" setup>
import { getSimpleMenuList } from '@/api/system/menu'
import { defaultProps, findNode, handleTree } from '@/utils/tree'

defineOptions({ name: 'MenuSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number // 选中的菜单编号
    showRoot?: boolean // 是否展示「主类目」根节点（id = 0）
  }>(),
  {
    modelValue: undefined,
    showRoot: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const selectValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})
const menuList = ref<Tree[]>() // 菜单树（不含「主类目」根节点），请求成功前为空
const menuTree = computed<Tree[]>(() => {
  if (!menuList.value) {
    return []
  }
  return props.showRoot ? [{ id: 0, name: '主类目', children: menuList.value }] : menuList.value
})

/** 加载菜单树 */
async function loadMenuTree() {
  try {
    menuList.value = handleTree(await getSimpleMenuList())
  } catch {
    // 请求失败的提示已由请求层统一展示，这里不再重复提示
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return findNode<Tree>(menuTree.value, (node: Tree) => node.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(loadMenuTree)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElTreeSelect
    v-model="selectValue"
    :data="menuTree"
    :default-expanded-keys="showRoot ? [0] : []"
    :props="defaultProps"
    check-strictly
    node-key="id"
  />
</template>
