<!-- 用车申请列表页 -->
<script setup lang="ts">
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'
import type { FormInstance } from 'element-plus'
import { DeptSelect } from '@/views/system/dept/components'
import {
  cancelVehicleApply,
  deleteVehicleApply,
  getVehicleApplyPage,
  submitVehicleApply
} from '@/api/oa/vehicle/apply'
import { getIntDictOptions, getDictLabel } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus, OA_VEHICLE_RETURN_STATUS } from '@/utils/constants'

import OaVehicleApplyForm from './modules/oa-vehicle-apply-form.vue'
import OaVehicleApplyDetail from './modules/oa-vehicle-apply-detail.vue'
import { OaVehicleReturnForm } from '../return/components'

defineOptions({ name: 'OaVehicleApply' })

const message = useMessage()
const { t } = useI18n()
const loading = ref(false)
const list = ref<OaVehicleApplyRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  // 搜索参数
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  vehicleNo: undefined,
  status: undefined,
  deptId: undefined,
  createTime: [],
  returnStatus: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaVehicleApplyForm>>()
const detailRef = ref<InstanceType<typeof OaVehicleApplyDetail>>()
const returnFormRef = ref<InstanceType<typeof OaVehicleReturnForm>>()
const router = useRouter()

/** 保存还车草稿后进入还车列表继续提交 */
function handleReturnSuccess() {
  router.push({ name: 'OaVehicleReturn' })
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVehicleApplyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑用车申请 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 审批进度 */
function handleProcessDetail(row: OaVehicleApplyRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId }
  })
}

/** 查看用车申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 还车按钮操作 */
function openReturnForm(applyId: number) {
  returnFormRef.value?.open(undefined, applyId)
}

/** 删除用车申请 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 删除草稿
  await deleteVehicleApply(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    // 操作的二次确认
    await message.confirm('确认提交用车申请？')
  } catch {
    return
  }
  // 提交申请并发起审批
  await submitVehicleApply(id)
  message.success('提交成功')
  // 刷新列表
  await handleRefresh()
}

/** 取消按钮操作 */
async function handleCancel(id: number) {
  try {
    // 操作的二次确认
    await message.confirm('确认取消用车申请？')
  } catch {
    return
  }
  // 执行业务操作
  await cancelVehicleApply(id)
  message.success('取消成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】会议室、车辆管理"
    url="https://doc.iocoder.cn/oa/administration/meeting-vehicle/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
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
          <ElOption label="未提交" :value="BpmProcessInstanceStatus.NOT_START" />
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== BpmProcessInstanceStatus.NOT_START
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="车辆" prop="vehicleNo">
        <ElInput
          v-model="queryParams.vehicleNo"
          placeholder="请输入车牌号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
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
      <ElFormItem label="还车状态" prop="returnStatus">
        <ElSelect
          v-model="queryParams.returnStatus"
          placeholder="请选择还车状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="status in OA_VEHICLE_RETURN_STATUS"
            :key="status"
            :label="getDictLabel(DICT_TYPE.OA_VEHICLE_RETURN_STATUS, status)"
            :value="status"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton
          v-hasPermi="['oa:vehicle-apply:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="单据编号" min-width="220">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.no }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="单据状态" width="110">
        <template #default="{ row }">
          <ElTag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </ElTag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="车辆" prop="vehicleNo" width="130" />
      <ElTableColumn label="用车事由" prop="reason" min-width="180" show-overflow-tooltip />
      <ElTableColumn
        label="出车时间"
        prop="startTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="回车时间"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="出车地点" prop="startLocation" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="回车地点" prop="endLocation" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="随行人" min-width="160" show-overflow-tooltip>
        <template #default="{ row }">{{ row.passenger }}</template>
      </ElTableColumn>
      <ElTableColumn label="还车状态" width="110">
        <template #default="{ row }">
          <ElTag
            :type="row.returnStatus === OA_VEHICLE_RETURN_STATUS.RETURNED ? 'success' : 'info'"
          >
            {{ getDictLabel(DICT_TYPE.OA_VEHICLE_RETURN_STATUS, row.returnStatus) }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="申请人" prop="userName" width="120" />
      <ElTableColumn label="申请部门" prop="deptName" width="160" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <ElButton
            v-if="row.processInstanceId"
            v-hasPermi="['oa:vehicle-apply:query']"
            link
            type="primary"
            @click="handleProcessDetail(row)"
          >
            进度
          </ElButton>
          <ElButton
            v-if="
              row.status === BpmProcessInstanceStatus.APPROVE &&
              row.returnStatus === OA_VEHICLE_RETURN_STATUS.PENDING_RETURN
            "
            v-hasPermi="['oa:vehicle-return:create']"
            link
            type="primary"
            @click="openReturnForm(row.id)"
          >
            还车
          </ElButton>
          <template v-if="row.status === BpmProcessInstanceStatus.NOT_START">
            <ElButton
              v-hasPermi="['oa:vehicle-apply:update']"
              link
              type="primary"
              @click="handleForm(row.id)"
            >
              修改
            </ElButton>
            <ElButton
              v-hasPermi="['oa:vehicle-apply:create']"
              link
              type="primary"
              @click="handleSubmit(row.id)"
            >
              提交
            </ElButton>
            <ElButton
              v-hasPermi="['oa:vehicle-apply:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </ElButton>
          </template>
          <ElButton
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:vehicle-apply:update']"
            link
            type="danger"
            @click="handleCancel(row.id)"
          >
            取消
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

  <!-- 表单及详情弹窗 -->
  <OaVehicleApplyForm ref="formRef" @success="handleRefresh" />
  <OaVehicleApplyDetail ref="detailRef" />
  <OaVehicleReturnForm ref="returnFormRef" @success="handleReturnSuccess" />
</template>
