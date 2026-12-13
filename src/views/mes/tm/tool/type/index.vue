<!-- 工具类型列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesTmToolTypePageReqVO, MesTmToolTypeRespVO } from '@/api/mes/tm/tool/type'

import { deleteToolType, exportToolType, getToolTypePage } from '@/api/mes/tm/tool/type'
import { DICT_TYPE, MesMaintenTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import ToolTypeForm from './modules/form.vue'

defineOptions({ name: 'MesTmToolType' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesTmToolTypeRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesTmToolTypePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  maintenType: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof ToolTypeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getToolTypePage(queryParams)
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

/** 新增、编辑或查看工具类型 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除工具类型 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteToolType(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出工具类型 */
async function handleExport() {
  try {
    await message.exportConfirm()
    // 发起导出
    exportLoading.value = true
    const data = await exportToolType(queryParams)
    download.excel(data, '工具类型.xls')
  } catch {
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【工具】工具类型、工装夹具台账" url="https://doc.iocoder.cn/mes/tm/tool/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="类型编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入类型编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="类型名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入类型名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="保养维护类型" prop="maintenType">
        <el-select
          v-model="queryParams.maintenType"
          placeholder="请选择保养维护类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_TM_MAINTEN_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['mes:tm-tool-type:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:tm-tool-type:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="类型编码" align="center" prop="code" width="120">
        <template #default="scope">
          <el-link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </el-link>
        </template>
      </el-table-column>
      <el-table-column label="类型名称" align="center" prop="name" min-width="150" />
      <el-table-column label="是否编码管理" align="center" prop="codeFlag" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.codeFlag" />
        </template>
      </el-table-column>
      <el-table-column label="保养维护类型" align="center" prop="maintenType" width="130">
        <template #default="scope">
          <DictTag
            v-if="scope.row.codeFlag"
            :type="DICT_TYPE.MES_TM_MAINTEN_TYPE"
            :value="scope.row.maintenType"
          />
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="保养周期" align="center" prop="maintenPeriod" width="100">
        <template #default="scope">
          <span
            v-if="
              scope.row.maintenPeriod != null &&
              scope.row.maintenType === MesMaintenTypeEnum.REGULAR
            "
          >
            {{ scope.row.maintenPeriod }} 天
          </span>
          <span
            v-else-if="
              scope.row.maintenPeriod != null && scope.row.maintenType === MesMaintenTypeEnum.USAGE
            "
          >
            {{ scope.row.maintenPeriod }} 次
          </span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="150" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:tm-tool-type:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:tm-tool-type:delete']"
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

  <!-- 表单弹窗 -->
  <ToolTypeForm ref="formRef" @success="handleRefresh" />
</template>
