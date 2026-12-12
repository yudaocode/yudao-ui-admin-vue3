<script lang="ts" setup>
import type { DeptSimpleRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'UserSelectModal' })

const emit = defineEmits<{
  confirm: [userList: UserSimpleRespVO[]]
}>()

const dialogVisible = ref(false)
const deptTree = ref<Tree[]>([])
const deptList = ref<DeptSimpleRespVO[]>([]) // 扁平的部门列表，用于按部门过滤用户
const userList = ref<UserSimpleRespVO[]>([])
const filteredUserList = ref<UserSimpleRespVO[]>([]) // 当前部门过滤后的用户列表
const selectedUserIds = ref<number[]>([])

const transferUserList = computed(() => {
  // 1.1 获取所有已选择的用户
  const selectedUsers = userList.value.filter((user) => selectedUserIds.value.includes(user.id))
  // 1.2 获取当前部门过滤后的未选择用户
  const filteredUnselectedUsers = filteredUserList.value.filter(
    (user) => !selectedUserIds.value.includes(user.id)
  )
  // 2. 合并并去重
  return [...selectedUsers, ...filteredUnselectedUsers]
}) // 已选择的用户 + 当前部门过滤后的未选用户

/** 打开弹窗，userIds 为已选用户编号 */
async function open(userIds?: number[]) {
  resetForm()
  // 加载部门、用户列表
  const deptData = await getSimpleDeptList()
  deptList.value = deptData
  deptTree.value = handleTree(deptData)
  userList.value = await getSimpleUserList()
  // 初始状态下，过滤列表等于所有用户列表
  filteredUserList.value = [...userList.value]
  selectedUserIds.value = userIds ? [...userIds] : []
  dialogVisible.value = true
}

/** 获取指定部门及其所有子部门的编号列表 */
function getChildDeptIds(deptId: number, depts: DeptSimpleRespVO[]): number[] {
  const ids = [deptId]
  depts
    .filter((dept) => dept.parentId === deptId)
    .forEach((child) => ids.push(...getChildDeptIds(child.id, depts)))
  return ids
}

/** 按部门过滤用户列表 */
function filterUserList(deptId?: number) {
  // 没有选择部门时，显示所有用户
  if (!deptId) {
    filteredUserList.value = [...userList.value]
    return
  }
  const deptIds = getChildDeptIds(deptId, deptList.value)
  filteredUserList.value = userList.value.filter(
    (user) => user.deptId !== undefined && deptIds.includes(user.deptId)
  )
}

/** 确认选择 */
function handleConfirm() {
  dialogVisible.value = false
  emit(
    'confirm',
    userList.value.filter((user) => selectedUserIds.value.includes(user.id))
  )
}

/** 重置表单 */
function resetForm() {
  deptTree.value = []
  deptList.value = []
  userList.value = []
  filteredUserList.value = []
  selectedUserIds.value = []
}

/** 处理部门被点击 */
function handleNodeClick(row: DeptSimpleRespVO) {
  filterUserList(row.id)
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="人员选择" width="800">
    <el-row class="gap2">
      <el-col :span="6">
        <ContentWrap class="h-1/1">
          <el-tree
            ref="treeRef"
            :data="deptTree"
            :expand-on-click-node="false"
            :props="defaultProps"
            default-expand-all
            highlight-current
            node-key="id"
            @node-click="handleNodeClick"
          />
        </ContentWrap>
      </el-col>
      <el-col :span="17">
        <el-transfer
          v-model="selectedUserIds"
          :titles="['未选', '已选']"
          filterable
          filter-placeholder="搜索成员"
          :data="transferUserList"
          :props="{ label: 'nickname', key: 'id' }"
        />
      </el-col>
    </el-row>
    <template #footer>
      <el-button :disabled="!selectedUserIds.length" type="primary" @click="handleConfirm">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
:deep() {
  .el-transfer {
    display: flex;
  }

  .el-transfer__buttons {
    display: flex !important;
    flex-direction: column-reverse;
    justify-content: center;
    gap: 20px;

    .el-transfer__button:nth-child(2) {
      margin: 0;
    }
  }
}
</style>
