<!-- 团队成员列表：用于 CRM 各详情页 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { CrmPermissionRespVO } from '@/api/crm/permission'

import { deletePermissionList, deleteSelfPermission, getPermissionList } from '@/api/crm/permission'
import { getCurrentUserId } from '@/utils/auth'
import { DICT_TYPE, PermissionLevelEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import CrmPermissionForm from './permission-form.vue'

defineOptions({ name: 'CrmPermissionList' })

const props = defineProps<{
  bizType: number // 模块类型
  bizId: number | undefined // 模块数据编号
  showAction: boolean // 是否展示操作按钮
}>()
const emit = defineEmits<{ quitTeam: [] }>()

const message = useMessage()

const loading = ref(true)
const list = ref<CrmPermissionRespVO[]>([])
const formData = ref({
  ownerUserId: 0
})
const multipleSelection = ref<CrmPermissionRespVO[]>([]) // 选中的团队成员
const elTableRef = ref<TableInstance>()
const formRef = ref<InstanceType<typeof CrmPermissionForm>>()
const validateOwnerUser = ref(false) // 当前用户是否为负责人
const validateWrite = ref(false) // 当前用户是否有编辑权限
const isPool = ref(false) // 是否为公海数据（没有负责人）

/** 刷新团队成员列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPermissionList({
      bizType: props.bizType,
      bizId: props.bizId
    })
    list.value = data
    const currentUserId = getCurrentUserId()
    const permission = list.value.find(
      (item) => item.userId === currentUserId && item.level === PermissionLevelEnum.OWNER
    )
    if (permission) {
      formData.value.ownerUserId = currentUserId
    }
  } finally {
    loading.value = false
  }
}

/** 新增团队成员 */
function handleForm() {
  formRef.value?.open('create', props.bizType, props.bizId!)
}

/** 编辑团队成员 */
function handleUpdate() {
  if (multipleSelection.value?.length === 0) {
    message.warning('请先选择团队成员后操作！')
    return
  }
  if (multipleSelection.value?.length > 1) {
    message.warning('编辑团队成员时只能选择一个！')
    return
  }
  formRef.value?.openUpdateLevel(
    'update',
    props.bizType,
    props.bizId!,
    multipleSelection.value[0].id!,
    multipleSelection.value[0].level
  )
}

/** 移除团队成员 */
async function handleDelete() {
  if (multipleSelection.value?.length === 0) {
    message.warning('请先选择团队成员后操作！')
    return
  }
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  const ids = multipleSelection.value.map((item) => item.id)
  await deletePermissionList(ids)
  message.success('移除团队成员成功！')
  await handleRefresh()
}

/** 记录勾选的团队成员 */
function handleSelectionChange(val: CrmPermissionRespVO[]) {
  if (val.findIndex((item) => item.level === PermissionLevelEnum.OWNER) !== -1) {
    message.warning('不能选择负责人！')
    elTableRef.value?.clearSelection()
    return
  }
  multipleSelection.value = val
}

/** 退出团队 */
async function handleQuit() {
  const currentUserId = getCurrentUserId()
  const permission = list.value.find(
    (item) => item.userId === currentUserId && item.level === PermissionLevelEnum.OWNER
  )
  if (permission) {
    message.warning('负责人不能退出团队！')
    return
  }
  const userPermission = list.value.find((item) => item.userId === currentUserId)
  if (!userPermission) {
    return
  }
  try {
    await message.confirm('确定要退出团队吗？')
  } catch {
    return
  }
  await deleteSelfPermission(userPermission.id!)
  message.success('退出团队成员成功！')
  emit('quitTeam')
}

/** 按团队成员计算当前用户的负责人、编辑权限和公海状态 */
watch(
  list,
  (newArr) => {
    isPool.value = false
    if (newArr?.length > 0) {
      isPool.value = !list.value.some((item) => item.level === PermissionLevelEnum.OWNER)
      validateOwnerUser.value = false
      validateWrite.value = false
      const userId = getCurrentUserId()
      list.value
        .filter((item) => item.userId === userId)
        .forEach((item) => {
          if (item.level === PermissionLevelEnum.OWNER) {
            validateOwnerUser.value = true
            validateWrite.value = true
          } else if (item.level === PermissionLevelEnum.WRITE) {
            validateWrite.value = true
          }
        })
    } else {
      isPool.value = true
    }
  },
  {
    immediate: true
  }
)

watch(
  () => props.bizId,
  (bizId) => {
    if (!bizId) {
      return
    }
    handleRefresh()
  },
  { immediate: true, deep: true }
)

defineExpose({ handleForm, validateOwnerUser, validateWrite, isPool })
</script>

<template>
  <!-- 操作栏 -->
  <ElRow v-if="showAction" justify="end">
    <ElButton v-if="validateOwnerUser" type="primary" @click="handleForm">
      <Icon class="mr-5px" icon="ep:plus" />
      新增
    </ElButton>
    <ElButton v-if="validateOwnerUser" @click="handleUpdate">
      <Icon class="mr-5px" icon="ep:edit" />
      编辑
    </ElButton>
    <ElButton v-if="validateOwnerUser" @click="handleDelete">
      <Icon class="mr-5px" icon="ep:delete" />
      移除
    </ElButton>
    <ElButton v-if="!validateOwnerUser && list.length > 0" type="danger" @click="handleQuit">
      退出团队
    </ElButton>
  </ElRow>
  <!-- 团队成员展示 -->
  <ElTable
    ref="elTableRef"
    v-loading="loading"
    :data="list"
    :show-overflow-tooltip="true"
    :stripe="true"
    class="mt-20px"
    @selection-change="handleSelectionChange"
  >
    <ElTableColumn type="selection" width="55" />
    <ElTableColumn align="center" label="姓名" prop="nickname" />
    <ElTableColumn align="center" label="部门" prop="deptName" />
    <ElTableColumn align="center" label="岗位" prop="postNames" />
    <ElTableColumn align="center" label="权限级别" prop="level">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.CRM_PERMISSION_LEVEL" :value="row.level" />
      </template>
    </ElTableColumn>
    <ElTableColumn
      :formatter="dateTimeColumnFormatter"
      align="center"
      label="加入时间"
      prop="createTime"
    />
  </ElTable>

  <!-- 表单弹窗 -->
  <CrmPermissionForm ref="formRef" @success="handleRefresh" />
</template>
