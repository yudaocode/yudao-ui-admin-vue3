<!-- 数据源配置列表页 -->
<script lang="ts" setup>
import type { DataSourceConfigRespVO } from '@/api/infra/data-source-config'

import {
  deleteDataSourceConfig,
  deleteDataSourceConfigList,
  getDataSourceConfigList
} from '@/api/infra/data-source-config'
import { dateTimeColumnFormatter } from '@/utils/date'

import DataSourceConfigForm from './modules/form.vue'

defineOptions({ name: 'InfraDataSourceConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<DataSourceConfigRespVO[]>([])
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof DataSourceConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getDataSourceConfigList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑数据源配置 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除数据源配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDataSourceConfig(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的数据源配置编号 */
function handleRowCheckboxChange(rows: DataSourceConfigRespVO[]) {
  // 过滤掉编号为 0 的主数据源
  checkedIds.value = rows.map((row) => row.id).filter((id) => id !== 0)
}

/** 批量删除数据源配置 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDataSourceConfigList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 操作栏 -->
    <ElForm class="-mb-15px" :inline="true">
      <ElFormItem>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['infra:data-source-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:data-source-config:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="主键编号" align="center" prop="id" />
      <ElTableColumn label="数据源名称" align="center" prop="name" />
      <ElTableColumn label="数据源连接" align="center" prop="url" :show-overflow-tooltip="true" />
      <ElTableColumn label="用户名" align="center" prop="username" />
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
            v-hasPermi="['infra:data-source-config:update']"
            :disabled="scope.row.id === 0"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:data-source-config:delete']"
            :disabled="scope.row.id === 0"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DataSourceConfigForm ref="formRef" @success="handleRefresh" />
</template>
