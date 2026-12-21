<!-- API 错误日志列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ApiErrorLogPageReqVO, ApiErrorLogRespVO } from '@/api/infra/api-error-log'

import {
  exportApiErrorLog,
  getApiErrorLogPage,
  updateApiErrorLogStatus
} from '@/api/infra/api-error-log'
import { DICT_TYPE, InfraApiErrorLogProcessStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import ApiErrorLogDetail from './modules/detail.vue'

defineOptions({ name: 'InfraApiErrorLog' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ApiErrorLogRespVO[]>([])
const queryParams = reactive<ApiErrorLogPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  userType: undefined,
  applicationName: undefined,
  requestUrl: undefined,
  processStatus: undefined,
  exceptionTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const detailRef = ref<InstanceType<typeof ApiErrorLogDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getApiErrorLogPage(queryParams)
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

/** 查看 API 错误日志详情 */
function handleDetail(row: ApiErrorLogRespVO) {
  detailRef.value?.open(row)
}

/** 导出 API 错误日志 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportApiErrorLog(queryParams)
    download.excel(data, '异常日志.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 标记 API 错误日志为已处理或已忽略 */
async function handleProcess(id: number, processStatus: number) {
  const type = processStatus === InfraApiErrorLogProcessStatusEnum.DONE ? '已处理' : '已忽略'
  try {
    await message.confirm('确认标记为' + type + '?')
  } catch {
    return
  }
  // 发起更新
  await updateApiErrorLogStatus(id, processStatus)
  await message.success(type)
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <doc-alert title="系统日志" url="https://doc.iocoder.cn/system-log/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="用户编号" prop="userId">
        <ElInput
          v-model="queryParams.userId"
          placeholder="请输入用户编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="用户类型" prop="userType">
        <ElSelect
          v-model="queryParams.userType"
          placeholder="请选择用户类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.USER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="应用名" prop="applicationName">
        <ElInput
          v-model="queryParams.applicationName"
          placeholder="请输入应用名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="异常时间" prop="exceptionTime">
        <ElDatePicker
          v-model="queryParams.exceptionTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="处理状态" prop="processStatus">
        <ElSelect
          v-model="queryParams.processStatus"
          placeholder="请选择处理状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:api-error-log:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="日志编号" align="center" prop="id" />
      <ElTableColumn label="用户编号" align="center" prop="userId" />
      <ElTableColumn label="用户类型" align="center" prop="userType">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="scope.row.userType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="应用名" align="center" prop="applicationName" width="200" />
      <ElTableColumn label="请求方法" align="center" prop="requestMethod" width="80" />
      <ElTableColumn label="请求地址" align="center" prop="requestUrl" width="180" />
      <ElTableColumn
        label="异常发生时间"
        align="center"
        prop="exceptionTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="异常名" align="center" prop="exceptionName" width="180" />
      <ElTableColumn label="处理状态" align="center" prop="processStatus">
        <template #default="scope">
          <dict-tag
            :type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS"
            :value="scope.row.processStatus"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['infra:api-error-log:query']"
          >
            详细
          </ElButton>
          <ElButton
            link
            type="primary"
            v-if="scope.row.processStatus === InfraApiErrorLogProcessStatusEnum.INIT"
            @click="handleProcess(scope.row.id, InfraApiErrorLogProcessStatusEnum.DONE)"
            v-hasPermi="['infra:api-error-log:update-status']"
          >
            已处理
          </ElButton>
          <ElButton
            link
            type="primary"
            v-if="scope.row.processStatus === InfraApiErrorLogProcessStatusEnum.INIT"
            @click="handleProcess(scope.row.id, InfraApiErrorLogProcessStatusEnum.IGNORE)"
            v-hasPermi="['infra:api-error-log:update-status']"
          >
            已忽略
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情弹窗 -->
  <ApiErrorLogDetail ref="detailRef" />
</template>
