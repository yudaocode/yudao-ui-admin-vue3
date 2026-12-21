<!-- API 访问日志列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ApiAccessLogPageReqVO, ApiAccessLogRespVO } from '@/api/infra/api-access-log'

import { exportApiAccessLog, getApiAccessLogPage } from '@/api/infra/api-access-log'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { formatDateTime } from '@/utils/date'

import ApiAccessLogDetail from './modules/detail.vue'

defineOptions({ name: 'InfraApiAccessLog' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ApiAccessLogRespVO[]>([])
const queryParams = reactive<ApiAccessLogPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  userType: undefined,
  applicationName: undefined,
  requestUrl: undefined,
  duration: undefined,
  resultCode: undefined,
  beginTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const detailRef = ref<InstanceType<typeof ApiAccessLogDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getApiAccessLogPage(queryParams)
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

/** 查看 API 访问日志详情 */
function handleDetail(row: ApiAccessLogRespVO) {
  detailRef.value?.open(row)
}

/** 导出 API 访问日志 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportApiAccessLog(queryParams)
    download.excel(data, 'API 访问日志.xls')
  } finally {
    exportLoading.value = false
  }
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
      <ElFormItem label="请求时间" prop="beginTime">
        <ElDatePicker
          v-model="queryParams.beginTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="执行时长" prop="duration">
        <ElInput
          v-model="queryParams.duration"
          placeholder="请输入执行时长"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="结果码" prop="resultCode">
        <ElInput
          v-model="queryParams.resultCode"
          placeholder="请输入结果码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:api-access-log:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="日志编号" align="center" prop="id" width="100" />
      <ElTableColumn label="用户编号" align="center" prop="userId" />
      <ElTableColumn label="用户类型" align="center" prop="userType">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.USER_TYPE" :value="scope.row.userType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="应用名" align="center" prop="applicationName" width="150" />
      <ElTableColumn label="请求方法" align="center" prop="requestMethod" width="80" />
      <ElTableColumn label="请求地址" align="center" prop="requestUrl" width="500" />
      <ElTableColumn label="请求时间" align="center" prop="beginTime" width="180">
        <template #default="scope">
          <span>{{ formatDateTime(scope.row.beginTime) }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="执行时长" align="center" prop="duration" width="180">
        <template #default="scope"> {{ scope.row.duration }} ms </template>
      </ElTableColumn>
      <ElTableColumn label="操作结果" align="center" prop="resultCode">
        <template #default="scope">
          {{ scope.row.resultCode === 0 ? '成功' : '失败(' + scope.row.resultMsg + ')' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作模块" align="center" prop="operateModule" width="180" />
      <ElTableColumn label="操作名" align="center" prop="operateName" width="180" />
      <ElTableColumn label="操作类型" align="center" prop="operateType">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_OPERATE_TYPE" :value="scope.row.operateType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" fixed="right" width="60">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDetail(scope.row)"
            v-hasPermi="['infra:api-access-log:query']"
          >
            详细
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
  <ApiAccessLogDetail ref="detailRef" />
</template>
