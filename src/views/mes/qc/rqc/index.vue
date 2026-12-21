<!-- 退货检验单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesQcRqcPageReqVO, MesQcRqcRespVO } from '@/api/mes/qc/rqc'

import { deleteRqc, exportRqc, getRqcPage } from '@/api/mes/qc/rqc'
import { DICT_TYPE, MesQcSourceDocTypeEnum, MesQcStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateColumnFormatter } from '@/utils/date'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { UserDialogSelect } from '@/views/system/user/components'

import { RqcForm } from './components'

defineOptions({ name: 'MesQcRqc' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesQcRqcRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcRqcPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  sourceDocType: undefined,
  sourceDocCode: undefined,
  itemId: undefined,
  batchCode: undefined,
  checkResult: undefined,
  inspectorUserId: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof RqcForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRqcPage(queryParams)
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

/** 新增、编辑或查看退货检验单 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除退货检验单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteRqc(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出退货检验单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportRqc(queryParams)
    download.excel(data, '退货检验单.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【质量】退货检验（RQC）" url="https://doc.iocoder.cn/mes/qc/rqc/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="检验单编号" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入检验单编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="来源单据类型" prop="sourceDocType">
        <ElSelect
          v-model="queryParams.sourceDocType"
          placeholder="请选择来源单据类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_SOURCE_DOC_TYPE).filter((dict) =>
              [MesQcSourceDocTypeEnum.RETURN_ISSUE, MesQcSourceDocTypeEnum.RETURN_SALES].includes(
                dict.value
              )
            )"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="来源单据编号" prop="sourceDocCode">
        <ElInput
          v-model="queryParams.sourceDocCode"
          placeholder="请输入来源单据编号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="产品物料" prop="itemId">
        <MdItemSelect
          v-model="queryParams.itemId"
          placeholder="请选择产品物料"
          clearable
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="批次号" prop="batchCode">
        <ElInput
          v-model="queryParams.batchCode"
          placeholder="请输入批次号"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="检测结果" prop="checkResult">
        <ElSelect
          v-model="queryParams.checkResult"
          placeholder="请选择检测结果"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_CHECK_RESULT)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="检测人员" prop="inspectorUserId">
        <UserDialogSelect
          v-model="queryParams.inspectorUserId"
          placeholder="请选择检测人员"
          clearable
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
          v-hasPermi="['mes:qc-rqc:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:qc-rqc:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="检验单编号" align="center" prop="code" width="160">
        <template #default="scope">
          <ElLink
            v-hasPermi="['mes:qc-rqc:query']"
            type="primary"
            @click="handleForm('detail', scope.row.id)"
          >
            {{ scope.row.code }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="检验单名称" align="center" prop="name" min-width="180" />
      <ElTableColumn label="来源单据类型" align="center" prop="sourceDocType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_QC_SOURCE_DOC_TYPE" :value="scope.row.sourceDocType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="来源单据编码" align="center" prop="sourceDocCode" width="160" />
      <ElTableColumn label="产品物料编码" align="center" prop="itemCode" width="130" />
      <ElTableColumn label="产品物料名称" align="center" prop="itemName" min-width="150" />
      <ElTableColumn label="规格型号" align="center" prop="itemSpecification" width="130" />
      <ElTableColumn label="单位" align="center" prop="unitName" width="80" />
      <ElTableColumn label="批次号" align="center" prop="batchCode" width="130" />
      <ElTableColumn label="检测结果" align="center" prop="checkResult" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_QC_CHECK_RESULT" :value="scope.row.checkResult" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="检测日期"
        align="center"
        prop="inspectDate"
        :formatter="dateColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="检测人员" align="center" prop="inspectorNickname" width="100" />
      <ElTableColumn label="单据状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_ORDER_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="180" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:qc-rqc:update']"
            v-if="scope.row.status === MesQcStatusEnum.DRAFT"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:qc-rqc:delete']"
            v-if="scope.row.status === MesQcStatusEnum.DRAFT"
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

  <!-- 表单弹窗 -->
  <RqcForm ref="formRef" @success="handleRefresh" />
</template>
