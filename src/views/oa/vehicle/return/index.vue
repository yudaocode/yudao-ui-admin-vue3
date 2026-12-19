<!-- 还车申请列表页 -->
<script setup lang="ts">
import type { OaVehicleReturnRespVO } from '@/api/oa/vehicle/return'
import type { FormInstance } from 'element-plus'
import { DeptSelect } from '@/views/system/dept/components'
import {
  cancelVehicleReturn,
  deleteVehicleReturn,
  getVehicleReturnPage,
  submitVehicleReturn
} from '@/api/oa/vehicle/return'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

import { OaVehicleReturnForm } from './components'
import OaVehicleReturnDetail from './modules/oa-vehicle-return-detail.vue'

defineOptions({ name: 'OaVehicleReturn' })

const router = useRouter()
const message = useMessage()
const { t } = useI18n()
const loading = ref(true)
const list = ref<OaVehicleReturnRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: undefined,
  status: undefined,
  vehicleNo: undefined,
  applyNo: undefined,
  deptId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVehicleReturnPage(queryParams)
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

const formRef = ref<InstanceType<typeof OaVehicleReturnForm>>()
/** 新增或编辑还车申请 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 审批进度 */
function handleProcessDetail(row: OaVehicleReturnRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId }
  })
}

const detailRef = ref<InstanceType<typeof OaVehicleReturnDetail>>()
/** 查看还车申请详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除还车申请 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteVehicleReturn(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 提交按钮操作 */
async function handleSubmit(id: number) {
  try {
    // 操作的二次确认
    await message.confirm('确认提交还车申请？')
    // 提交申请并发起审批
    await submitVehicleReturn(id)
    message.success('提交成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 取消按钮操作 */
async function handleCancel(id: number) {
  try {
    // 操作的二次确认
    await message.confirm('确认取消还车申请？')
    // 发起取消
    await cancelVehicleReturn(id)
    message.success('取消成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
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
          <el-option label="未提交" :value="BpmProcessInstanceStatus.NOT_START" />
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS).filter(
              (item) => item.value !== BpmProcessInstanceStatus.NOT_START
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="车辆" prop="vehicleNo">
        <el-input
          v-model="queryParams.vehicleNo"
          placeholder="请输入车牌号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="用车申请单" prop="applyNo">
        <el-input
          v-model="queryParams.applyNo"
          placeholder="请输入用车申请单"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="申请部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" /> 重置</el-button>
        <el-button
          v-hasPermi="['oa:vehicle-return:create']"
          type="primary"
          plain
          @click="handleForm()"
        >
          <Icon icon="ep:plus" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="单据编号" min-width="220">
        <template #default="{ row }">
          <el-button link type="primary" @click="handleDetail(row.id)">{{ row.no }}</el-button>
        </template>
      </el-table-column>
      <el-table-column
        label="流程实例编号"
        prop="processInstanceId"
        min-width="220"
        show-overflow-tooltip
      />
      <el-table-column label="单据状态" width="110">
        <template #default="{ row }">
          <el-tag v-if="row.status === BpmProcessInstanceStatus.NOT_START" type="info">
            未提交
          </el-tag>
          <DictTag v-else :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="row.status" />
        </template>
      </el-table-column>
      <el-table-column label="用车申请单" prop="applyNo" min-width="220" />
      <el-table-column label="车辆" prop="vehicleNo" width="130" />
      <el-table-column
        label="回车时间"
        prop="actualReturnTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column
        label="回车地点"
        prop="returnLocation"
        min-width="160"
        show-overflow-tooltip
      />
      <el-table-column label="申请人" prop="userName" width="120" />
      <el-table-column label="申请部门" prop="deptName" width="160" show-overflow-tooltip />
      <el-table-column
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="row.processInstanceId"
            v-hasPermi="['oa:vehicle-return:query']"
            link
            type="primary"
            @click="handleProcessDetail(row)"
          >
            进度
          </el-button>
          <template v-if="row.status === BpmProcessInstanceStatus.NOT_START">
            <el-button
              v-hasPermi="['oa:vehicle-return:update']"
              link
              type="primary"
              @click="handleForm(row.id)"
            >
              修改
            </el-button>
            <el-button
              v-hasPermi="['oa:vehicle-return:create']"
              link
              type="primary"
              @click="handleSubmit(row.id)"
            >
              提交
            </el-button>
            <el-button
              v-hasPermi="['oa:vehicle-return:delete']"
              link
              type="danger"
              @click="handleDelete(row.id)"
            >
              删除
            </el-button>
          </template>
          <el-button
            v-if="row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['oa:vehicle-return:update']"
            link
            type="danger"
            @click="handleCancel(row.id)"
          >
            取消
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

  <!-- 表单弹窗：添加/修改 -->
  <OaVehicleReturnForm ref="formRef" @success="handleRefresh" />
  <!-- 详情弹窗 -->
  <OaVehicleReturnDetail ref="detailRef" />
</template>
