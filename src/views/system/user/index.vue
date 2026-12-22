<!-- 用户列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { UserPageReqVO, UserRespVO } from '@/api/system/user'

import { ElMessageBox } from 'element-plus'

import {
  deleteUser,
  deleteUserList,
  exportUser,
  getUserPage,
  resetUserPassword,
  updateUserStatus
} from '@/api/system/user'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { DeptTreeSelect } from '@/views/system/dept/components'

import UserAssignRoleForm from './modules/assign-role-form.vue'
import UserForm from './modules/form.vue'
import UserImportForm from './modules/import-form.vue'

defineOptions({ name: 'SystemUser' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<UserRespVO[]>([])
const queryParams = reactive<UserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  username: undefined,
  mobile: undefined,
  status: undefined,
  deptId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof UserForm>>()
const importFormRef = ref<InstanceType<typeof UserImportForm>>()
const assignRoleFormRef = ref<InstanceType<typeof UserAssignRoleForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 按部门筛选用户，切换或清空部门后回到第一页 */
async function handleDeptNodeClick(deptId: number | undefined) {
  queryParams.deptId = deptId
  await handleQuery()
}

/** 新增或编辑用户 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除用户 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteUser(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的用户编号 */
function handleRowCheckboxChange(rows: UserRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除用户 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteUserList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导入用户 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导出用户 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportUser(queryParams)
    download.excel(data, '用户数据.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 更新用户状态 */
async function handleStatusChange(row: UserRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要"' + text + '""' + row.username + '"用户吗?')
    // 发起更新状态
    await updateUserStatus(row.id, row.status)
  } catch {
    // 取消或失败时恢复开关状态
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 分发「更多」下拉里的行操作 */
function handleCommand(command: string, row: UserRespVO) {
  switch (command) {
    case 'handleDelete':
      return handleDelete(row.id)
    case 'handleResetPwd':
      return handleResetPwd(row)
    case 'handleAssignRole':
      handleAssignRole(row)
      break
    default:
      break
  }
}

/** 重置用户密码 */
async function handleResetPwd(row: UserRespVO) {
  let password: string
  try {
    const result = await ElMessageBox.prompt(
      '请输入"' + row.username + '"的新密码',
      t('common.reminder'),
      {
        confirmButtonText: t('common.ok'),
        cancelButtonText: t('common.cancel'),
        type: 'warning',
        inputValidator: (value) => (value.length >= 4 && value.length <= 16) || '密码长度为 4-16 位'
      }
    )
    password = result.value
  } catch {
    return
  }
  // 发起重置
  await resetUserPassword(row.id, password)
  message.success('修改成功，新密码是：' + password)
}

/** 分配用户角色 */
function handleAssignRole(row: UserRespVO) {
  assignRoleFormRef.value?.open(row)
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="用户体系" url="https://doc.iocoder.cn/user-center/" />
  <DocAlert title="三方登陆" url="https://doc.iocoder.cn/social-user/" />
  <DocAlert title="Excel 导入导出" url="https://doc.iocoder.cn/excel-import-and-export/" />

  <ElRow :gutter="20">
    <!-- 左侧部门树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <DeptTreeSelect @node-click="handleDeptNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          class="-mb-15px"
          :model="queryParams"
          ref="queryFormRef"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="用户名称" prop="username">
            <ElInput
              v-model="queryParams.username"
              placeholder="请输入用户名称"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput
              v-model="queryParams.mobile"
              placeholder="请输入手机号码"
              clearable
              @keyup.enter="handleQuery"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择用户状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="创建时间" prop="createTime">
            <ElDatePicker
              v-model="queryParams.createTime"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="datetimerange"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              class="!w-240px"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery"><Icon icon="ep:search" />搜索</ElButton>
            <ElButton @click="handleReset"><Icon icon="ep:refresh" />重置</ElButton>
            <ElButton
              type="primary"
              plain
              @click="handleForm()"
              v-hasPermi="['system:user:create']"
            >
              <Icon icon="ep:plus" /> 新增
            </ElButton>
            <ElButton
              type="warning"
              plain
              @click="handleImport"
              v-hasPermi="['system:user:import']"
            >
              <Icon icon="ep:upload" /> 导入
            </ElButton>
            <ElButton
              type="success"
              plain
              @click="handleExport"
              :loading="exportLoading"
              v-hasPermi="['system:user:export']"
            >
              <Icon icon="ep:download" />导出
            </ElButton>
            <ElButton
              type="danger"
              plain
              :disabled="checkedIds.length === 0"
              @click="handleDeleteBatch"
              v-hasPermi="['system:user:delete']"
            >
              <Icon icon="ep:delete" />批量删除
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>
      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
          <ElTableColumn type="selection" width="55" />
          <ElTableColumn label="用户编号" align="center" key="id" prop="id" />
          <ElTableColumn
            label="用户名称"
            align="center"
            prop="username"
            :show-overflow-tooltip="true"
          />
          <ElTableColumn
            label="用户昵称"
            align="center"
            prop="nickname"
            :show-overflow-tooltip="true"
          />
          <ElTableColumn
            label="部门"
            align="center"
            key="deptName"
            prop="deptName"
            :show-overflow-tooltip="true"
          />
          <ElTableColumn label="手机号码" align="center" prop="mobile" width="120" />
          <ElTableColumn label="状态" key="status">
            <template #default="scope">
              <ElSwitch
                v-model="scope.row.status"
                :active-value="0"
                :inactive-value="1"
                @change="handleStatusChange(scope.row)"
                :disabled="!checkPermi(['system:user:update'])"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="180"
          />
          <ElTableColumn label="操作" align="center" width="160">
            <template #default="scope">
              <div class="flex items-center justify-center">
                <ElButton
                  type="primary"
                  link
                  @click="handleForm(scope.row.id)"
                  v-hasPermi="['system:user:update']"
                >
                  <Icon icon="ep:edit" />修改
                </ElButton>
                <ElDropdown
                  @command="(command) => handleCommand(command, scope.row)"
                  v-hasPermi="[
                    'system:user:delete',
                    'system:user:update-password',
                    'system:permission:assign-user-role'
                  ]"
                >
                  <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
                  <template #dropdown>
                    <ElDropdownMenu>
                      <ElDropdownItem
                        command="handleDelete"
                        v-if="checkPermi(['system:user:delete'])"
                      >
                        <Icon icon="ep:delete" />删除
                      </ElDropdownItem>
                      <ElDropdownItem
                        command="handleResetPwd"
                        v-if="checkPermi(['system:user:update-password'])"
                      >
                        <Icon icon="ep:key" />重置密码
                      </ElDropdownItem>
                      <ElDropdownItem
                        command="handleAssignRole"
                        v-if="checkPermi(['system:permission:assign-user-role'])"
                      >
                        <Icon icon="ep:circle-check" />分配角色
                      </ElDropdownItem>
                    </ElDropdownMenu>
                  </template>
                </ElDropdown>
              </div>
            </template>
          </ElTableColumn>
        </ElTable>
        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="handleRefresh"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <UserForm ref="formRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <UserImportForm ref="importFormRef" @success="handleRefresh" />
  <!-- 分配角色弹窗 -->
  <UserAssignRoleForm ref="assignRoleFormRef" @success="handleRefresh" />
</template>
