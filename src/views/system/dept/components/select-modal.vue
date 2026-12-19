<script lang="ts" setup>
import type { CheckedInfo, TreeInstance, TreeKey } from 'element-plus'
import type { DeptSimpleRespVO } from '@/api/system/dept'

import { getSimpleDeptList } from '@/api/system/dept'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'DeptSelectModal' })

const props = withDefaults(
  defineProps<{
    checkStrictly?: boolean // 是否严格遵循父子不互相关联
    multiple?: boolean // 是否支持多选
  }>(),
  {
    checkStrictly: true,
    multiple: true
  }
)

const emit = defineEmits<{
  confirm: [deptList: DeptSimpleRespVO[]]
}>()

const dialogVisible = ref(false)
const formLoading = ref(false)
const treeRef = ref<TreeInstance>()
const deptList = ref<DeptSimpleRespVO[]>([]) // 扁平的部门列表，confirm 时按勾选编号取出
const deptTree = ref<Tree[]>([])
const selectedDeptIds = ref<TreeKey[]>([]) // 勾选的部门编号，即树的 node-key
const treeCheckStrictly = computed(() => props.checkStrictly || !props.multiple) // 单选强制父子不联动

/** 打开弹窗，deptIds 为已选部门编号 */
async function open(deptIds?: number[]) {
  resetForm()
  formLoading.value = true
  try {
    deptList.value = await getSimpleDeptList()
    // handleTree 会给节点挂 children，用副本构树，confirm 回传的仍是原始精简部门
    deptTree.value = handleTree(deptList.value.map((dept) => ({ ...dept })))
  } finally {
    formLoading.value = false
  }
  dialogVisible.value = true
  // 等树渲染后再设置已选择的部门；单选只取第一个
  if (deptIds?.length) {
    await nextTick()
    treeRef.value!.setCheckedKeys(props.multiple ? deptIds : deptIds.slice(0, 1))
    selectedDeptIds.value = treeRef.value!.getCheckedKeys()
  }
}

/** 处理选中状态变化 */
function handleCheck(dept: DeptSimpleRespVO, { checkedKeys }: CheckedInfo) {
  if (props.multiple) {
    selectedDeptIds.value = checkedKeys
    return
  }
  // 单选只认本次点击的节点：勾上即只留它，取消即清空
  selectedDeptIds.value = checkedKeys.includes(dept.id) ? [dept.id] : []
  treeRef.value!.setCheckedKeys(selectedDeptIds.value)
}

/** 确认选择 */
function handleConfirm() {
  dialogVisible.value = false
  emit(
    'confirm',
    deptList.value.filter((dept) => selectedDeptIds.value.includes(dept.id))
  )
}

/** 重置表单 */
function resetForm() {
  deptList.value = []
  deptTree.value = []
  selectedDeptIds.value = []
  treeRef.value?.setCheckedKeys([])
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="部门选择" width="600">
    <el-row v-loading="formLoading">
      <el-col :span="24">
        <ContentWrap class="h-1/1">
          <el-tree
            ref="treeRef"
            :data="deptTree"
            :props="defaultProps"
            show-checkbox
            :check-strictly="treeCheckStrictly"
            check-on-click-node
            default-expand-all
            highlight-current
            node-key="id"
            @check="handleCheck"
          />
        </ContentWrap>
      </el-col>
    </el-row>
    <template #footer>
      <el-button
        :disabled="formLoading || !selectedDeptIds.length"
        type="primary"
        @click="handleConfirm"
      >
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
