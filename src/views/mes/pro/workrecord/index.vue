<!-- 工作记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesProWorkRecordLogPageReqVO,
  MesProWorkRecordLogRespVO
} from '@/api/mes/pro/workrecord'

import { exportWorkRecordLog, getWorkRecordLogPage } from '@/api/mes/pro/workrecord'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { UserDialogSelect } from '@/views/system/user/components'

import WorkRecordStatusBar from './modules/status-bar.vue'

defineOptions({ name: 'MesProWorkRecordLog' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<MesProWorkRecordLogRespVO[]>([])
const exportLoading = ref(false)
const queryParams = reactive<MesProWorkRecordLogPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  workstationId: undefined,
  type: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getWorkRecordLogPage(queryParams)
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

/** 导出工作记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportWorkRecordLog(queryParams)
    download.excel(data, '工作记录.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【生产】工作记录" url="https://doc.iocoder.cn/mes/pro/work-record/" />

  <ContentWrap>
    <WorkRecordStatusBar @change="handleRefresh" />

    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="用户" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" placeholder="请选择用户" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="工作站" prop="workstationId">
        <MdWorkstationSelect
          v-model="queryParams.workstationId"
          placeholder="请选择工作站"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="操作类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择操作类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_WORK_RECORD_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="操作时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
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
          v-hasPermi="['mes:pro-workrecord:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      row-key="id"
    >
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="用户" align="center" prop="userNickname" />
      <ElTableColumn label="工作站编码" align="center" prop="workstationCode" />
      <ElTableColumn label="工作站名称" align="center" prop="workstationName" />
      <ElTableColumn label="操作类型" align="center" prop="type" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_WORK_RECORD_TYPE" :value="scope.row.type" />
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
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
