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
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateFormatter } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { MesProAndonStatusEnum } from '@/views/mes/utils/constants'
import { UserSelectV2 } from '@/views/system/user/components'

import { AndonConfigDialog } from '../config/components'
import AndonRecordForm from './modules/form.vue'

defineOptions({ name: 'MesProAndon' })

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
    // 发起删除
    await deleteAndonRecord(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出安灯呼叫记录 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportAndonRecord(queryParams)
    download.excel(data, '安灯呼叫记录.xls')
  } catch {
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="工作站" prop="workstationId">
        <MdWorkstationSelect
          v-model="queryParams.workstationId"
          placeholder="请选择工作站"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="发起人" prop="userId">
        <UserSelectV2 v-model="queryParams.userId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="处置人" prop="handlerUserId">
        <UserSelectV2 v-model="queryParams.handlerUserId" class="!w-240px" />
      </el-form-item>
      <el-form-item label="处理状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_ANDON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="发起时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:pro-andon-record:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="warning"
          plain
          @click="handleConfig"
          v-hasPermi="['mes:pro-andon-config:query']"
        >
          <Icon icon="ep:setting" class="mr-5px" /> 安灯设置
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-andon-record:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="工作站编码" align="center" prop="workstationCode" width="120" />
      <el-table-column label="工作站名称" align="center" prop="workstationName" min-width="120" />
      <el-table-column label="工单编码" align="center" prop="workOrderCode" width="140" />
      <el-table-column label="工序名称" align="center" prop="processName" width="120" />
      <el-table-column label="发起人" align="center" prop="userNickname" width="100" />
      <el-table-column
        label="发起时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180"
      />
      <el-table-column label="呼叫原因" align="center" prop="reason" min-width="150" />
      <el-table-column label="级别" align="center" prop="level" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_ANDON_LEVEL" :value="scope.row.level" />
        </template>
      </el-table-column>
      <el-table-column
        label="处理时间"
        align="center"
        prop="handleTime"
        :formatter="dateFormatter"
        width="180"
      />
      <el-table-column label="处理人" align="center" prop="handlerUserNickname" width="100" />
      <el-table-column label="处置状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_ANDON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="200" fixed="right">
        <template #default="scope">
          <el-button
            v-if="scope.row.status === MesProAndonStatusEnum.ACTIVE"
            link
            type="success"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:update']"
          >
            处置
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm('detail', scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:query']"
          >
            详情
          </el-button>
          <el-button
            v-if="scope.row.status === MesProAndonStatusEnum.ACTIVE"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-andon-record:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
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
