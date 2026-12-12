<script lang="ts" setup>
import type { TreeInstance } from 'element-plus'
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
    checkStrictly: false,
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
const selectedDeptIds = ref<number[]>([])

/** 打开弹窗，selectedList 为已选部门 */
async function open(selectedList?: DeptSimpleRespVO[]) {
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
  // 等树渲染后再设置已选择的部门
  if (selectedList?.length) {
    await nextTick()
    selectedDeptIds.value = selectedList.map((dept) => dept.id)
    treeRef.value?.setCheckedKeys(selectedDeptIds.value)
  }
}

/** 处理选中状态变化 */
function handleCheck() {
  const keys = treeRef.value!.getCheckedKeys() as number[]
  if (props.multiple || keys.length <= 1) {
    selectedDeptIds.value = keys
    return
  }
  // 单选模式下，只保留最后选择的节点
  const lastSelectedId = keys[keys.length - 1]
  selectedDeptIds.value = [lastSelectedId]
  treeRef.value!.setCheckedKeys([lastSelectedId])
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
            :check-strictly="checkStrictly"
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
