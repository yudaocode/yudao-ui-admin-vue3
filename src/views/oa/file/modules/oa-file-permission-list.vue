<script setup lang="ts">
import type { OaFilePermissionRespVO } from '@/api/oa/file/permission'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { DeptSimpleRespVO } from '@/api/system/dept'
import { deleteFilePermission, getFilePermissionList } from '@/api/oa/file/permission'
import { getSimpleUserList } from '@/api/system/user'
import { getSimpleDeptList } from '@/api/system/dept'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, OA_FILE_SUBJECT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import OaFilePermissionForm from './oa-file-permission-form.vue'

defineOptions({ name: 'OaFilePermissionList' })

const message = useMessage()
const dialogVisible = ref(false)
const loading = ref(false)
const nodeId = ref(0)
const list = ref<OaFilePermissionRespVO[]>([])
const formRef = ref<InstanceType<typeof OaFilePermissionForm>>()
const userList = ref<UserSimpleRespVO[]>([])
const deptList = ref<DeptSimpleRespVO[]>([])

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  nodeId.value = id
  list.value = []
  loading.value = true
  try {
    const [permissions, users, depts] = await Promise.all([
      getFilePermissionList(id),
      getSimpleUserList(),
      getSimpleDeptList()
    ])
    list.value = permissions
    userList.value = users
    deptList.value = depts
  } finally {
    loading.value = false
  }
}

/** 查询共享权限列表 */
async function getList() {
  loading.value = true
  try {
    list.value = await getFilePermissionList(nodeId.value)
  } finally {
    loading.value = false
  }
}

/** 获得共享对象名称 */
function getSubjectName(row: OaFilePermissionRespVO) {
  return row.subjectType === OA_FILE_SUBJECT_TYPE.USER
    ? userList.value.find((item) => item.id === row.subjectId)?.nickname
    : deptList.value.find((item) => item.id === row.subjectId)?.name
}

/** 打开新增、修改表单 */
function openForm(type: string, row?: OaFilePermissionRespVO) {
  formRef.value?.open(type, nodeId.value, row)
}

const emit = defineEmits(['success'])
/** 共享变更后刷新列表 */
async function handleSuccess() {
  await getList()
  emit('success')
}

/** 取消共享 */
async function handleDelete(id: number) {
  try {
    // 取消共享的二次确认
    await message.delConfirm('是否取消该共享权限？')
    // 发起取消共享
    loading.value = true
    await deleteFilePermission(id)
    message.success('取消成功')
    await handleSuccess()
  } catch {
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="共享设置" width="850px">
    <!-- 列表操作 -->
    <el-button type="primary" plain class="mb-16px" :disabled="loading" @click="openForm('create')">
      <Icon icon="ep:plus" /> 新增
    </el-button>
    <!-- 共享权限列表 -->
    <el-table v-loading="loading" :data="list">
      <el-table-column label="类型" width="80">
        <template #default="{ row }">
          {{ getDictLabel(DICT_TYPE.OA_FILE_SUBJECT_TYPE, row.subjectType) }}
        </template>
      </el-table-column>
      <el-table-column label="共享对象" min-width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ getSubjectName(row) }}</template>
      </el-table-column>
      <el-table-column label="权限" width="90">
        <template #default="{ row }">
          {{ getDictLabel(DICT_TYPE.OA_FILE_PERMISSION_LEVEL, row.level) }}
        </template>
      </el-table-column>
      <el-table-column label="继承" width="70">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="row.inherit" />
        </template>
      </el-table-column>
      <el-table-column
        label="到期时间"
        prop="expireTime"
        :formatter="dateTimeColumnFormatter"
        width="165"
      />
      <el-table-column label="操作" align="center" width="150">
        <template #default="{ row }">
          <el-button :disabled="loading" link type="primary" @click="openForm('update', row)">
            修改
          </el-button>
          <el-button :disabled="loading" link type="danger" @click="handleDelete(row.id)">
            取消共享
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>

    <!-- 新增、修改共享权限 -->
    <OaFilePermissionForm ref="formRef" @success="handleSuccess" />
  </Dialog>
</template>
