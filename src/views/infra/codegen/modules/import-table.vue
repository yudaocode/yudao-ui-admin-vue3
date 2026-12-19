<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { DatabaseTableRespVO } from '@/api/infra/codegen'
import type { DataSourceConfigRespVO } from '@/api/infra/data-source-config'

import { createCodegenList, getDatabaseTableList } from '@/api/infra/codegen'
import { getDataSourceConfigList } from '@/api/infra/data-source-config'

defineOptions({ name: 'InfraCodegenImportTable' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const dbTableLoading = ref(true)
const dbTableList = ref<DatabaseTableRespVO[]>([])
const queryParams = reactive<{ dataSourceConfigId: number; name?: string; comment?: string }>({
  name: undefined,
  comment: undefined,
  dataSourceConfigId: 0
})
const dataSourceConfigList = ref<DataSourceConfigRespVO[]>([])
const tableRef = ref<TableInstance>()
const tableList = ref<string[]>([]) // 勾选的表名

/** 打开弹窗 */
async function open() {
  dataSourceConfigList.value = await getDataSourceConfigList()
  queryParams.dataSourceConfigId = dataSourceConfigList.value[0].id
  dialogVisible.value = true
  await handleRefresh()
}

/** 查询数据库表 */
async function handleRefresh() {
  dbTableLoading.value = true
  try {
    dbTableList.value = await getDatabaseTableList(queryParams)
  } finally {
    dbTableLoading.value = false
  }
}

/** 重置搜索条件，数据源回到第一个 */
async function handleReset() {
  queryParams.name = undefined
  queryParams.comment = undefined
  queryParams.dataSourceConfigId = dataSourceConfigList.value[0].id
  await handleRefresh()
}

/** 点击行时切换勾选 */
function handleRowClick(row: DatabaseTableRespVO) {
  tableRef.value?.toggleRowSelection(row)
}

/** 记录勾选的表名 */
function handleSelectionChange(selection: DatabaseTableRespVO[]) {
  tableList.value = selection.map((item) => item.name)
}

/** 导入勾选的表 */
async function handleImport() {
  dbTableLoading.value = true
  try {
    await createCodegenList({
      dataSourceConfigId: queryParams.dataSourceConfigId,
      tableNames: tableList.value
    })
    message.success('导入成功')
    emit('success')
    handleClose()
  } finally {
    dbTableLoading.value = false
  }
}

/** 关闭弹窗 */
function handleClose() {
  dialogVisible.value = false
  tableList.value = []
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="导入表" width="800px">
    <!-- 搜索 -->
    <el-form ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
      <el-form-item label="数据源" prop="dataSourceConfigId">
        <el-select
          v-model="queryParams.dataSourceConfigId"
          class="!w-240px"
          placeholder="请选择数据源"
        >
          <el-option
            v-for="config in dataSourceConfigList"
            :key="config.id"
            :label="config.name"
            :value="config.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="表名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入表名称"
          @keyup.enter="handleRefresh"
        />
      </el-form-item>
      <el-form-item label="表描述" prop="comment">
        <el-input
          v-model="queryParams.comment"
          class="!w-240px"
          clearable
          placeholder="请输入表描述"
          @keyup.enter="handleRefresh"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleRefresh">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
    <!-- 列表 -->
    <el-row>
      <el-table
        ref="tableRef"
        v-loading="dbTableLoading"
        :data="dbTableList"
        height="260px"
        @row-click="handleRowClick"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column :show-overflow-tooltip="true" label="表名称" prop="name" />
        <el-table-column :show-overflow-tooltip="true" label="表描述" prop="comment" />
      </el-table>
    </el-row>
    <!-- 操作 -->
    <template #footer>
      <el-button
        :disabled="tableList.length === 0 || dbTableLoading"
        type="primary"
        @click="handleImport"
      >
        导入
      </el-button>
      <el-button @click="handleClose">关闭</el-button>
    </template>
  </Dialog>
</template>
