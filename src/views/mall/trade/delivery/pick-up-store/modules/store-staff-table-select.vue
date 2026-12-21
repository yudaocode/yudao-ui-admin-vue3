<!-- TODO 芋艿：这块后续抽个独立的组件出来 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { UserRespVO } from '@/api/system/user'

import { getUserPage } from '@/api/system/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DeptTreeSelect } from '@/views/system/dept/components'

const emits = defineEmits<{
  change: [users: UserRespVO[]]
}>() // 确认选择时的触发事件

const isCheckAll = ref(false)
const isIndeterminate = ref(false) // 全选框是否处于中间状态：不是全部选中 && 任意一个选中
const checkedUsers = ref<UserRespVO[]>([])
const checkedStatus = ref<Record<string, boolean>>({}) // 选中状态：key 为用户编号，value 为是否选中

const dialogTitle = '选择店员'
const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<UserRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  username: undefined as string | undefined,
  mobile: undefined as string | undefined,
  status: undefined as number | undefined,
  deptId: undefined as number | undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()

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
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 处理部门被点击 */
async function handleDeptNodeClick(deptId: number | undefined) {
  queryParams.deptId = deptId
  await handleRefresh()
}

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  loading.value = true
  try {
    await handleRefresh()
  } finally {
    loading.value = false
  }
}

/** 全选/全不选 */
function handleCheckAll(checked: boolean) {
  isCheckAll.value = checked
  isIndeterminate.value = false

  list.value.forEach((user) => handleCheckOne(checked, user, false))
}

/**
 * 选中一行
 * @param checked 是否选中
 * @param user 用户
 * @param isCalcCheckAll 是否计算全选
 */
function handleCheckOne(checked: boolean, user: UserRespVO, isCalcCheckAll: boolean) {
  if (checked) {
    checkedUsers.value.push(user)
    checkedStatus.value[user.id] = true
  } else {
    const index = findCheckedIndex(user)
    if (index > -1) {
      checkedUsers.value.splice(index, 1)
      checkedStatus.value[user.id] = false
      isCheckAll.value = false
    }
  }

  // 计算全选框状态
  if (isCalcCheckAll) {
    calculateIsCheckAll()
  }
}

/** 查找用户在已选中列表中的索引 */
function findCheckedIndex(user: UserRespVO) {
  return checkedUsers.value.findIndex((item) => item.id === user.id)
}

/** 计算全选框状态 */
function calculateIsCheckAll() {
  isCheckAll.value = list.value.every((user) => checkedStatus.value[user.id])
  // 计算中间状态：不是全部选中 && 任意一个选中
  isIndeterminate.value =
    !isCheckAll.value && list.value.some((user) => checkedStatus.value[user.id])
}

/** 多选完成 */
function handleEmitChange() {
  // 关闭弹窗
  dialogVisible.value = false
  emits('change', [...checkedUsers.value])
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="60%">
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
                placeholder="用户状态"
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
            </ElFormItem>
          </ElForm>
        </ContentWrap>
        <ContentWrap>
          <ElTable v-loading="loading" :data="list">
            <ElTableColumn width="55">
              <template #header>
                <ElCheckbox
                  v-model="isCheckAll"
                  :indeterminate="isIndeterminate"
                  @change="handleCheckAll"
                />
              </template>
              <template #default="{ row }">
                <ElCheckbox
                  v-model="checkedStatus[row.id]"
                  @change="(checked: boolean) => handleCheckOne(checked, row, true)"
                />
              </template>
            </ElTableColumn>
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
                <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
              </template>
            </ElTableColumn>
            <ElTableColumn
              label="创建时间"
              align="center"
              prop="createTime"
              :formatter="dateTimeColumnFormatter"
              width="180"
            />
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
    <template #footer>
      <ElButton type="primary" @click="handleEmitChange">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
