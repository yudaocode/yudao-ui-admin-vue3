<!-- 安灯呼叫记录列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  MesProAndonRecordPageReqVO,
  MesProAndonRecordRespVO
} from '@/api/mes/pro/andon/record'

import {
  deleteAndonRecord,
  exportAndonRecord,
  getAndonRecordPage
} from '@/api/mes/pro/andon/record'
import { DICT_TYPE, MesProAndonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { UserDialogSelect } from '@/views/system/user/components'

import { AndonConfigDialog } from '../config/components'
import AndonRecordForm from './modules/form.vue'

defineOptions({ name: 'MesProAndonRecord' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<MesProAndonRecordRespVO[]>([])
const queryParams = reactive<MesProAndonRecordPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  workstationId: undefined,
  userId: undefined,
  handlerUserId: undefined,
  status: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof AndonRecordForm>>()
const configDialogRef = ref<InstanceType<typeof AndonConfigDialog>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAndonRecordPage(queryParams)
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

/** 打开安灯呼叫记录表单：新增、处置或查看详情 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 打开安灯设置弹窗 */
function handleConfig() {
  configDialogRef.value?.open()
}

/** 删除安灯呼叫记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAndonRecord(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出安灯呼叫记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportAndonRecord(queryParams)
    download.excel(data, '安灯呼叫记录.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【生产】安灯配置、安灯呼叫" url="https://doc.iocoder.cn/mes/pro/andon/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="工作站" prop="workstationId">
        <MdWorkstationSelect
          v-model="queryParams.workstationId"
          placeholder="请选择工作站"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="发起人" prop="userId">
        <UserDialogSelect v-model="queryParams.userId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="处置人" prop="handlerUserId">
        <UserDialogSelect v-model="queryParams.handlerUserId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="处理状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_ANDON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发起时间" prop="createTime">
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
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:pro-andon-record:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="warning"
          plain
          @click="handleConfig"
          v-hasPermi="['mes:pro-andon-config:query']"
        >
          <Icon icon="ep:setting" class="mr-5px" /> 安灯设置
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-andon-record:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="工作站编码" align="center" prop="workstationCode" width="120" />
      <ElTableColumn label="工作站名称" align="center" prop="workstationName" min-width="120" />
      <ElTableColumn label="工单编码" align="center" prop="workOrderCode" width="140" />
      <ElTableColumn label="工序名称" align="center" prop="processName" width="120" />
      <ElTableColumn label="发起人" align="center" prop="userNickname" width="100" />
      <ElTableColumn
        label="发起时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="呼叫原因" align="center" prop="reason" min-width="150" />
      <ElTableColumn label="级别" align="center" prop="level" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_ANDON_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="处理时间"
        align="center"
        prop="handleTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="处理人" align="center" prop="handlerUserNickname" width="100" />
      <ElTableColumn label="处置状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_ANDON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="scope.row.status === MesProAndonStatusEnum.ACTIVE"
            link
            type="success"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:update']"
          >
            处置
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:query']"
          >
            详情
          </ElButton>
          <ElButton
            v-if="scope.row.status === MesProAndonStatusEnum.ACTIVE"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:delete']"
          >
            删除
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

  <!-- 弹窗：新增/处置/详情 -->
  <AndonRecordForm ref="formRef" @success="handleRefresh" />
  <!-- 弹窗：安灯设置 -->
  <AndonConfigDialog ref="configDialogRef" />
</template>
