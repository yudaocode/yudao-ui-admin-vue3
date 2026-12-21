<!-- 参数配置列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ConfigPageReqVO, ConfigRespVO } from '@/api/infra/config'

import { deleteConfig, deleteConfigList, exportConfig, getConfigPage } from '@/api/infra/config'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import ConfigForm from './modules/form.vue'

defineOptions({ name: 'InfraConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ConfigRespVO[]>([])
const queryParams = reactive<ConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  key: undefined,
  type: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof ConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getConfigPage(queryParams)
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

/** 新增或编辑参数配置 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除参数配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteConfig(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的参数配置编号 */
function handleRowCheckboxChange(rows: ConfigRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除参数配置 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteConfigList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出参数配置 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportConfig(queryParams)
    download.excel(data, '参数配置.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <doc-alert title="配置中心" url="https://doc.iocoder.cn/config-center/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="参数名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入参数名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="参数键名" prop="key">
        <ElInput
          v-model="queryParams.key"
          placeholder="请输入参数键名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="系统内置" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择系统内置"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_CONFIG_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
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
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['infra:config:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:config:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:config:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="参数主键" align="center" prop="id" />
      <ElTableColumn label="参数分类" align="center" prop="category" />
      <ElTableColumn label="参数名称" align="center" prop="name" :show-overflow-tooltip="true" />
      <ElTableColumn label="参数键名" align="center" prop="key" :show-overflow-tooltip="true" />
      <ElTableColumn label="参数键值" align="center" prop="value" />
      <ElTableColumn label="是否可见" align="center" prop="visible">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.visible" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="系统内置" align="center" prop="type">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.INFRA_CONFIG_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:config:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:config:delete']"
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
  <ConfigForm ref="formRef" @success="handleRefresh" />
</template>
