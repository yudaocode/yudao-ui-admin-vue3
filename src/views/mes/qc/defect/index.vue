<!-- 缺陷类型列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesQcDefectPageReqVO, MesQcDefectRespVO } from '@/api/mes/qc/defect'

import { deleteDefect, exportDefect, getDefectPage } from '@/api/mes/qc/defect'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import DefectForm from './modules/form.vue'

defineOptions({ name: 'MesQcDefect' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesQcDefectRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcDefectPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  type: undefined,
  level: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof DefectForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDefectPage(queryParams)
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

/** 新增或编辑缺陷类型 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除缺陷类型 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDefect(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出缺陷类型 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportDefect(queryParams)
    download.excel(data, '缺陷类型.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【质量】检测项设置、常见缺陷" url="https://doc.iocoder.cn/mes/qc/base/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="缺陷编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入缺陷编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="缺陷描述" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入缺陷描述"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="检测项类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择检测项类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_INDICATOR_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="缺陷等级" prop="level">
        <ElSelect
          v-model="queryParams.level"
          placeholder="请选择缺陷等级"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_DEFECT_LEVEL)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['mes:qc-defect:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:qc-defect:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="缺陷编码" align="center" prop="code" width="120" />
      <ElTableColumn label="缺陷描述" align="center" prop="name" min-width="200" />
      <ElTableColumn label="检测项类型" align="center" prop="type" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="缺陷等级" align="center" prop="level" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_DEFECT_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" min-width="150" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="130">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:qc-defect:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:qc-defect:delete']"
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
  <DefectForm ref="formRef" @success="handleRefresh" />
</template>
