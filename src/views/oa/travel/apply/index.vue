<!-- 出差申请列表页 -->
<script setup lang="ts">
import type { OaTravelApplyRespVO } from '@/api/oa/travel/apply'
import type { FormInstance } from 'element-plus'

import {
  cancelTravelApply,
  deleteTravelApply,
  getTravelApplyPage,
  submitTravelApply
} from '@/api/oa/travel/apply'
import { DeptSelect } from '@/views/system/dept/components'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

import OaTravelApplyForm from './modules/oa-travel-apply-form.vue'
import OaTravelApplyDetail from './modules/oa-travel-apply-detail.vue'

defineOptions({ name: 'OaTravelApply' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()
const loading = ref(false)
const list = ref<OaTravelApplyRespVO[]>([])
const total = ref(0)
const formRef = ref<InstanceType<typeof OaTravelApplyForm>>()
const detailRef = ref<InstanceType<typeof OaTravelApplyDetail>>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: undefined,
  deptId: undefined,
  createTime: [],
  reimburseStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTravelApplyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑出差申请 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 查看出差申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 判断单据是否允许修改、提交及删除 */
function isEditable(row: OaTravelApplyRespVO) {
  return [
    BpmProcessInstanceStatus.NOT_START,
    BpmProcessInstanceStatus.REJECT,
    BpmProcessInstanceStatus.CANCEL
  ].includes(row.status!)
}

/** 删除单据 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteTravelApply(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    // 提交的二次确认
    await message.confirm('确认提交出差申请？')
  } catch {
    return
  }
  // 发起提交
  await submitTravelApply(id)
  message.success('提交成功')
  // 刷新列表
  await handleRefresh()
}

/** 撤回按钮操作 */
async function handleCancel(id: number) {
  try {
    // 撤回的二次确认
    await message.confirm('确认撤回当前单据？')
  } catch {
    return
  }
  // 发起撤回
  await cancelTravelApply(id)
  message.success('撤回成功')
  // 刷新列表
  await handleRefresh()
}

/** 查看审批进度 */
function openProcess(row: OaTravelApplyRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【流程】出差、费用报销" url="https://doc.iocoder.cn/oa/travel-reimbursement/" />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      class="-mb-15px"
    >
      <ElFormItem label="单据编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入单据编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption label="未提交" :value="-1" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== -1
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" placeholder="请选择申请部门" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="报销状态" prop="reimburseStatus">
        <ElSelect
          v-model="queryParams.reimburseStatus"
          placeholder="请选择报销状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getBoolDictOptions(DICT_TYPE.OA_REIMBURSE_STATUS)"
            :key="String(dict.value)"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:travel-apply:save']"
          type="primary"
          plain
          @click="handleForm('create')"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" min-width="200">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="单据状态" width="110" align="center">
        <template #default="{ row }">
          <ElTag v-if="row.status === -1" type="info">未提交</ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>

      <ElTableColumn
        label="出差事由"
        prop="reason"
        min-width="220"
        header-align="center"
        show-overflow-tooltip
      />
      <ElTableColumn label="开始日期" width="180" header-align="center">
        <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
      </ElTableColumn>
      <ElTableColumn label="结束日期" width="180" header-align="center">
        <template #default="{ row }">{{ formatDateTime(row.endTime) }}</template>
      </ElTableColumn>
      <ElTableColumn label="天数" prop="days" width="80" align="center" />
      <ElTableColumn
        label="预计费用"
        prop="estimatedPrice"
        width="130"
        align="right"
        header-align="center"
      />
      <ElTableColumn label="报销状态" width="110" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_REIMBURSE_STATUS" :value="row.reimburseStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请人" prop="creatorName" width="120" header-align="center" />
      <ElTableColumn label="申请部门" prop="deptName" min-width="140" header-align="center" />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
        header-align="center"
      />
      <ElTableColumn label="操作" fixed="right" width="260" align="center">
        <template #default="{ row }">
          <ElButton
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-apply:save']"
            link
            type="primary"
            @click="handleForm('update', row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-apply:save']"
            link
            type="primary"
            @click="handleSubmit(row.id)"
          >
            提交
          </ElButton>
          <ElButton
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-apply:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:travel-apply:save']"
            link
            type="primary"
            @click="handleCancel(row.id)"
          >
            撤回
          </ElButton>
          <ElButton v-if="row.processInstanceId" link type="primary" @click="openProcess(row)">
            审批进度
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单及详情 -->
  <OaTravelApplyForm ref="formRef" @success="handleRefresh" />
  <OaTravelApplyDetail ref="detailRef" />
</template>
