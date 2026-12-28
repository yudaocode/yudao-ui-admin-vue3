<!--
  系统用户选择弹窗（支持单选/多选）

  对齐 MdVendorSelectDialog 架构模式 + userSelect 左侧部门树
  搜索字段 & 展示字段：用户名称、用户昵称、部门、手机号码

  Props:
    multiple — true 多选（checkbox），false 单选（radio）；默认 true
    deptId   — 部门 ID
  Events:
    selected(rows: UserRespVO[]) — 确认选择后触发，单选时数组长度为 1
  Expose:
    open(selectedIds?: number[]) — 打开弹窗，可传入已选 ID 用于预选高亮
-->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { UserPageReqVO, UserRespVO } from '@/api/system/user'

import { getUserList, getUserPage } from '@/api/system/user'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DeptTreeSelect } from '@/views/system/dept/components'

defineOptions({ name: 'UserSelectDialog' })

const props = withDefaults(
  defineProps<{
    title?: string
    multiple?: boolean // true 多选（checkbox），false 单选（radio）
    deptId?: number // 部门 ID
  }>(),
  {
    title: '人员选择',
    multiple: true
  }
)
const emit = defineEmits<{
  selected: [rows: UserRespVO[], activityId?: any]
}>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const list = ref<UserRespVO[]>([])
const total = ref(0)
const activityId = ref() // 打开弹窗时透传的业务标识，随 selected 事件回传
const queryParams = reactive<UserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  username: undefined,
  nickname: undefined,
  mobile: undefined,
  status: CommonStatusEnum.ENABLE, // 默认只查启用
  deptId: undefined // 左侧部门树选中的部门
})
const deptTreeRef = ref<InstanceType<typeof DeptTreeSelect>>()
const tableRef = ref<TableInstance>()
const selectedRows = ref<UserRespVO[]>([]) // 多选模式：选中行
const selectedRadioId = ref<number>() // 单选模式：选中 ID
const currentRadioRow = ref<UserRespVO>() // 单选模式：选中行对象
const preSelectedIds = ref<number[]>([]) // 打开弹窗时传入的已选 ID
const preDisabledIds = ref<number[]>([]) // 打开弹窗时传入的禁选 ID
const seenIds = new Set<number>() // 本次打开后在表格中出现过的用户编号

/** 刷新当前页 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
    // 只给首次出现的行恢复预选，翻页回来不覆盖用户的取消或改选
    const newRows = data.list.filter((row) => !seenIds.has(row.id))
    newRows.forEach((row) => seenIds.add(row.id))
    await nextTick()
    applyPreSelection(newRows)
  } finally {
    loading.value = false
  }
}

/** 搜索：回到第一页 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置：恢复默认条件并清空部门树选中 */
async function handleReset() {
  queryParams.username = undefined
  queryParams.nickname = undefined
  queryParams.mobile = undefined
  queryParams.status = CommonStatusEnum.ENABLE
  queryParams.deptId = undefined
  deptTreeRef.value?.reset()
  await handleQuery()
}

/** 选择部门后按部门筛选 */
async function handleDeptNodeClick(deptId: number | undefined) {
  queryParams.deptId = deptId
  await handleQuery()
}

/** 恢复预选状态（首次出现的行） */
function applyPreSelection(rows: UserRespVO[]) {
  if (preSelectedIds.value.length === 0) {
    return
  }
  if (props.multiple) {
    const table = tableRef.value
    if (!table) {
      return
    }
    rows.forEach((row) => {
      if (preSelectedIds.value.includes(row.id)) {
        table.toggleRowSelection(row, true)
      }
    })
  } else {
    if (currentRadioRow.value) {
      return
    }
    const match = rows.find((row) => preSelectedIds.value.includes(row.id))
    if (match) {
      selectedRadioId.value = match.id
      currentRadioRow.value = match
    }
  }
}

/** 禁选或已停用的用户不可新选；已停用但当前选中的用户仍可取消 */
function isRowDisabled(row: UserRespVO) {
  if (preDisabledIds.value.includes(row.id)) {
    return true
  }
  if (row.status === CommonStatusEnum.ENABLE) {
    return false
  }
  if (props.multiple) {
    return !selectedRows.value.some((item) => item.id === row.id)
  }
  return selectedRadioId.value !== row.id
}

/** 多选：禁选行不可勾选 */
function selectable(row: UserRespVO) {
  return !isRowDisabled(row)
}

/** 多选：记录勾选行 */
function handleSelectionChange(rows: UserRespVO[]) {
  if (props.multiple) {
    selectedRows.value = rows
  }
}

/** 单选：记录选中行 */
function handleRadioChange(row: UserRespVO) {
  currentRadioRow.value = row
}

/** 单击行：单选模式下点击整行即选中，多选不处理（避免和双击冲突） */
function handleRowClick(row: UserRespVO) {
  if (isRowDisabled(row)) {
    return
  }
  if (props.multiple) {
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
}

/** 双击行：多选模式切换勾选，单选模式直接确认 */
function handleRowDblClick(row: UserRespVO) {
  if (isRowDisabled(row)) {
    return
  }
  if (props.multiple) {
    tableRef.value?.toggleRowSelection(row)
    return
  }
  selectedRadioId.value = row.id
  currentRadioRow.value = row
  return confirmSelect()
}

/** 确认选择 */
async function confirmSelect() {
  if (props.multiple) {
    // 没在表格中出现过的已选用户（其它页、已停用等）原样保留
    const keptIds = preSelectedIds.value.filter((id) => !seenIds.has(id))
    if (selectedRows.value.length === 0 && keptIds.length === 0) {
      message.warning('请至少选择一条数据')
      return
    }
    let keptRows: UserRespVO[] = []
    if (keptIds.length > 0) {
      loading.value = true
      try {
        keptRows = await getUserList(keptIds)
      } finally {
        loading.value = false
      }
    }
    emit('selected', [...keptRows, ...selectedRows.value], activityId.value)
  } else {
    if (!currentRadioRow.value) {
      message.warning('请选择一条数据')
      return
    }
    emit('selected', [currentRadioRow.value], activityId.value)
  }
  dialogVisible.value = false
}

/** 打开弹窗，可传入已选 ID 用于预选高亮 */
async function open(selectedIds?: number[], disabledIds?: number[], _activityId?: any) {
  preDisabledIds.value = disabledIds ?? []
  activityId.value = _activityId
  dialogVisible.value = true
  // 重置查询条件和页码，避免二次打开继承上次过滤上下文
  queryParams.username = undefined
  queryParams.nickname = undefined
  queryParams.mobile = undefined
  queryParams.status = CommonStatusEnum.ENABLE
  queryParams.deptId = props.deptId
  queryParams.pageNo = 1
  // 清空上一次的选中状态
  selectedRows.value = []
  selectedRadioId.value = undefined
  currentRadioRow.value = undefined
  seenIds.clear()
  preSelectedIds.value = (selectedIds ?? []).filter((id) => !preDisabledIds.value.includes(id))
  // 清空部门树选中，多选模式清空跨页缓存的勾选
  await nextTick()
  deptTreeRef.value?.reset()
  tableRef.value?.clearSelection()
  await handleRefresh()
  if (queryParams.deptId) {
    deptTreeRef.value?.setCurrent(queryParams.deptId)
  }
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="80%" align-center append-to-body>
    <ElRow class="h-[calc(100vh-196px)]" :gutter="15">
      <!-- 左侧部门树 -->
      <ElCol class="h-full" :span="5" :xs="24">
        <ContentWrap class="h-full" :body-style="{ height: '100%', '--el-card-padding': '0px' }">
          <DeptTreeSelect ref="deptTreeRef" @node-click="handleDeptNodeClick" />
        </ContentWrap>
      </ElCol>
      <!-- 右侧：搜索表单 + 用户表格 -->
      <ElCol class="h-full overflow-auto" :span="19" :xs="24">
        <ContentWrap>
          <ElForm class="-mb-[15px]" :inline="true" :model="queryParams" label-width="72px">
            <ElFormItem label="用户名称">
              <ElInput
                v-model="queryParams.username"
                placeholder="请输入用户名称"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </ElFormItem>
            <ElFormItem label="用户昵称">
              <ElInput
                v-model="queryParams.nickname"
                placeholder="请输入用户昵称"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </ElFormItem>
            <ElFormItem label="手机号码">
              <ElInput
                v-model="queryParams.mobile"
                placeholder="请输入手机号码"
                clearable
                @keyup.enter="handleQuery"
                class="!w-240px"
              />
            </ElFormItem>
            <ElFormItem label="状态">
              <ElSelect
                v-model="queryParams.status"
                placeholder="请选择状态"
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
            <ElFormItem>
              <ElButton @click="handleQuery">
                <Icon icon="ep:search" class="mr-5px" /> 搜索
              </ElButton>
              <ElButton @click="handleReset">
                <Icon icon="ep:refresh" class="mr-5px" /> 重置
              </ElButton>
            </ElFormItem>
          </ElForm>
        </ContentWrap>
        <!-- 数据表格：单选 radio / 多选 checkbox 统一在一个 table 内 -->
        <ContentWrap
          class="h-[calc(100%-var(--content-wrap-padding,10px)*2-var(--content-wrap-margin,15px)*2-32px*2-3px*2-2px)] !mb-0"
          :body-style="{ height: '100%', padding: 'var(--content-wrap-padding,10px)' }"
        >
          <ElTable
            ref="tableRef"
            class="!h-[calc(100%-32px-30px+var(--content-wrap-padding,10px))]"
            v-loading="loading"
            :data="list"
            :stripe="true"
            :show-overflow-tooltip="true"
            row-key="id"
            :highlight-current-row="!multiple"
            @selection-change="handleSelectionChange"
            @row-click="handleRowClick"
            @row-dblclick="handleRowDblClick"
          >
            <!-- 多选：checkbox（reserve-selection 保证跨页勾选不丢失） -->
            <ElTableColumn
              v-if="multiple"
              type="selection"
              :selectable="selectable"
              :reserve-selection="true"
              width="50"
              align="center"
            />
            <!-- 单选：radio -->
            <ElTableColumn v-else width="50" align="center">
              <template #default="{ row }">
                <ElRadio
                  v-model="selectedRadioId"
                  :value="row.id"
                  class="radio-no-label"
                  :disabled="isRowDisabled(row)"
                  @change="handleRadioChange(row)"
                />
              </template>
            </ElTableColumn>
            <ElTableColumn label="用户编号" align="center" prop="id" width="150" />
            <ElTableColumn label="用户名称" align="center" prop="username" width="150" />
            <ElTableColumn label="用户昵称" align="left" prop="nickname" min-width="150" />
            <ElTableColumn label="部门" align="center" prop="deptName" width="150" />
            <ElTableColumn label="手机号码" align="center" prop="mobile" width="130" />
            <ElTableColumn label="状态" align="center" prop="status" width="80">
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
      <ElButton type="primary" @click="confirmSelect">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>

<style lang="scss" scoped>
/* 隐藏 radio 的 label 文字，只保留圆圈 */
.radio-no-label {
  :deep(.el-radio__label) {
    display: none;
  }
}
</style>
