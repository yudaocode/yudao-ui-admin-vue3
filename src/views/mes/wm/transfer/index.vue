<!-- 转移单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesWmTransferPageReqVO, MesWmTransferRespVO } from '@/api/mes/wm/transfer'

import {
  cancelTransfer,
  deleteTransfer,
  exportTransfer,
  getTransferPage
} from '@/api/mes/wm/transfer'
import { DICT_TYPE, MesWmTransferStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'

import TransferForm from './modules/form.vue'

defineOptions({ name: 'MesWmTransfer' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesWmTransferRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesWmTransferPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof TransferForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTransferPage(queryParams)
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

/** 新增或编辑转移单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 取消转移单 */
async function handleCancel(id: number) {
  try {
    await message.confirm('确认取消该转移单？取消后不可恢复。')
  } catch {
    return
  }
  await cancelTransfer(id)
  message.success('取消成功')
  await handleRefresh()
}

/** 删除转移单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTransfer(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出转移单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportTransfer(queryParams)
    download.excel(data, '转移单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【仓库】调拨单、装箱管理" url="https://doc.iocoder.cn/mes/wm/transfer/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="100px"
      class="-mb-15px"
    >
      <ElFormItem label="转移单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入转移单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="转移单名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入转移单名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="转移单类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择转移单类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_TRANSFER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="单据状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择单据状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_TRANSFER_STATUS)"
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
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:wm-transfer:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:wm-transfer:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="转移单编号" align="center" prop="code" min-width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="转移单名称" align="center" prop="name" min-width="160" />
      <ElTableColumn label="转移单类型" align="center" prop="type" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_TRANSFER_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否配送" align="center" prop="deliveryFlag" width="100">
        <template #default="scope">
          <ElTag :type="scope.row.deliveryFlag ? 'success' : 'info'">
            {{ scope.row.deliveryFlag ? '是' : '否' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="转移日期"
        align="center"
        prop="transferDate"
        :formatter="dateColumnFormatter"
        width="180"
      />
      <ElTableColumn label="单据状态" align="center" prop="status" min-width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_WM_TRANSFER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="240" fixed="right">
        <template #default="scope">
          <!-- 草稿：编辑、删除 -->
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:wm-transfer:update']"
            v-if="scope.row.status === MesWmTransferStatusEnum.PREPARE"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:wm-transfer:delete']"
            v-if="scope.row.status === MesWmTransferStatusEnum.PREPARE"
          >
            删除
          </ElButton>
          <!-- 待确认：到货确认、取消 -->
          <ElButton
            link
            type="success"
            @click="handleForm('confirm', scope.row.id)"
            v-hasPermi="['mes:wm-transfer:update']"
            v-if="scope.row.status === MesWmTransferStatusEnum.UNCONFIRMED"
          >
            到货确认
          </ElButton>
          <!-- 待上架：执行上架、取消 -->
          <ElButton
            link
            type="success"
            @click="handleForm('stock', scope.row.id)"
            v-hasPermi="['mes:wm-transfer:update']"
            v-if="scope.row.status === MesWmTransferStatusEnum.APPROVING"
          >
            执行上架
          </ElButton>
          <!-- 待执行：执行转移、取消 -->
          <ElButton
            link
            type="success"
            @click="handleForm('finish', scope.row.id)"
            v-hasPermi="['mes:wm-transfer:finish']"
            v-if="scope.row.status === MesWmTransferStatusEnum.APPROVED"
          >
            执行转移
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleCancel(scope.row.id)"
            v-hasPermi="['mes:wm-transfer:update']"
            v-if="
              [
                MesWmTransferStatusEnum.UNCONFIRMED,
                MesWmTransferStatusEnum.APPROVING,
                MesWmTransferStatusEnum.APPROVED
              ].includes(scope.row.status)
            "
          >
            取消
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

  <!-- 表单弹窗 -->
  <TransferForm ref="formRef" @success="handleRefresh" />
</template>
