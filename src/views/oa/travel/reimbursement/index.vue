<!-- 差旅报销列表页 -->
<script setup lang="ts">
import type { OaTravelReimbursementRespVO } from '@/api/oa/travel/reimbursement'
import type { FormInstance } from 'element-plus'

import {
  cancelTravelReimbursement,
  deleteTravelReimbursement,
  getTravelReimbursementPage,
  submitTravelReimbursement
} from '@/api/oa/travel/reimbursement'
import { DeptSelect } from '@/views/system/dept/components'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

import OaTravelReimbursementForm from './modules/oa-travel-reimbursement-form.vue'
import OaTravelReimbursementDetail from './modules/oa-travel-reimbursement-detail.vue'

defineOptions({ name: 'OaTravelReimbursement' })

const message = useMessage()
const router = useRouter()
const loading = ref(false)
const list = ref<OaTravelReimbursementRespVO[]>([])
const total = ref(0)
const formRef = ref<InstanceType<typeof OaTravelReimbursementForm>>()
const detailRef = ref<InstanceType<typeof OaTravelReimbursementDetail>>()
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: undefined,
  deptId: undefined,
  createTime: [],
  payStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTravelReimbursementPage(queryParams)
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

/** 新增或编辑差旅报销 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 查看差旅报销详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 判断单据是否允许修改、提交及删除 */
function isEditable(row: OaTravelReimbursementRespVO) {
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
    await deleteTravelReimbursement(id)
    message.success('删除成功')
    await handleRefresh()
  } catch {}
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    // 提交的二次确认
    await message.confirm('确认提交差旅报销申请？')
    // 发起提交
    await submitTravelReimbursement(id)
    message.success('提交成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 撤回按钮操作 */
async function handleCancel(id: number) {
  try {
    // 撤回的二次确认
    await message.confirm('确认撤回当前单据？')
    // 发起撤回
    await cancelTravelReimbursement(id)
    message.success('撤回成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 查看审批进度 */
function openProcess(row: OaTravelReimbursementRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId }
  })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert title="【流程】出差、费用报销" url="https://doc.iocoder.cn/oa/travel-reimbursement/" />
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      class="-mb-15px"
    >
      <el-form-item label="单据编号" prop="no">
        <el-input
          v-model="queryParams.no"
          placeholder="请输入单据编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="单据状态" prop="status">
        <el-select
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <el-option label="未提交" :value="-1" />
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== -1
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" placeholder="请选择申请部门" class="!w-240px" />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          type="datetimerange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="支付状态" prop="payStatus">
        <el-select
          v-model="queryParams.payStatus"
          placeholder="请选择支付状态"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getBoolDictOptions(DICT_TYPE.OA_PAY_STATUS)"
            :key="String(dict.value)"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button
          v-hasPermi="['oa:travel-reimbursement:save']"
          type="primary"
          plain
          @click="handleForm('create')"
        >
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="单据编号" min-width="200">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleDetail(row.id)">{{ row.no }}</el-button>
        </template>
      </el-table-column>
      <el-table-column label="单据状态" width="110" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.status === -1" type="info">未提交</el-tag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="关联出差单号"
        prop="travelApplyNo"
        min-width="200"
        header-align="center"
      />
      <el-table-column
        label="出差事由"
        prop="reason"
        min-width="220"
        header-align="center"
        show-overflow-tooltip
      />
      <el-table-column label="开始日期" width="180" header-align="center">
        <template #default="{ row }">{{ formatDateTime(row.startTime) }}</template>
      </el-table-column>
      <el-table-column label="结束日期" width="180" header-align="center">
        <template #default="{ row }">{{ formatDateTime(row.endTime) }}</template>
      </el-table-column>

      <el-table-column
        label="报销总金额"
        prop="totalPrice"
        width="130"
        align="right"
        header-align="center"
      />
      <el-table-column label="支付状态" width="110" align="center">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_PAY_STATUS" :value="row.payStatus" />
        </template>
      </el-table-column>
      <el-table-column label="申请人" prop="creatorName" width="120" header-align="center" />
      <el-table-column label="申请部门" prop="deptName" min-width="140" header-align="center" />
      <el-table-column
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
        header-align="center"
      />
      <el-table-column label="操作" fixed="right" width="260" align="center">
        <template #default="{ row }">
          <el-button
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-reimbursement:save']"
            link
            type="primary"
            @click="handleForm('update', row.id)"
          >
            修改
          </el-button>
          <el-button
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-reimbursement:save']"
            link
            type="primary"
            @click="handleSubmit(row.id)"
          >
            提交
          </el-button>
          <el-button
            v-if="isEditable(row)"
            v-hasPermi="['oa:travel-reimbursement:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </el-button>
          <el-button
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:travel-reimbursement:save']"
            link
            type="primary"
            @click="handleCancel(row.id)"
          >
            撤回
          </el-button>
          <el-button v-if="row.processInstanceId" link type="primary" @click="openProcess(row)">
            审批进度
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单及详情 -->
  <OaTravelReimbursementForm ref="formRef" @success="handleRefresh" />
  <OaTravelReimbursementDetail ref="detailRef" />
</template>
