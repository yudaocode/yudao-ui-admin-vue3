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
    // 发起删除
    await deleteDataSourceConfig(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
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
    // 发起批量删除
    await deleteDataSourceConfigList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 操作栏 -->
    <el-form class="-mb-15px" :inline="true">
      <el-form-item>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['infra:data-source-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:data-source-config:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="主键编号" align="center" prop="id" />
      <el-table-column label="数据源名称" align="center" prop="name" />
      <el-table-column label="数据源连接" align="center" prop="url" :show-overflow-tooltip="true" />
      <el-table-column label="用户名" align="center" prop="username" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:data-source-config:update']"
            :disabled="scope.row.id === 0"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:data-source-config:delete']"
            :disabled="scope.row.id === 0"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DataSourceConfigForm ref="formRef" @success="handleRefresh" />
</template>
