<!-- 班组列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesCalTeamPageReqVO, MesCalTeamRespVO } from '@/api/mes/cal/team'

import { deleteTeam, exportTeam, getTeamPage } from '@/api/mes/cal/team'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import CalTeamForm from './modules/form.vue'

defineOptions({ name: 'MesCalTeam' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesCalTeamRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesCalTeamPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  calendarType: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CalTeamForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTeamPage(queryParams)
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

/** 新增、编辑或查看班组 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除班组 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTeam(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出班组 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportTeam(queryParams)
    download.excel(data, '班组.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【排班】班组设置、节假日设置" url="https://doc.iocoder.cn/mes/cal/team/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="85px"
    >
      <ElFormItem label="班组编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入班组编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="班组名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入班组名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="班组类型" prop="calendarType">
        <ElSelect
          v-model="queryParams.calendarType"
          placeholder="请选择班组类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_CALENDAR_TYPE)"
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
          v-hasPermi="['mes:cal-team:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:cal-team:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="班组编码" align="center" prop="code" min-width="120">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="班组名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="班组类型" align="center" prop="calendarType" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_CAL_CALENDAR_TYPE" :value="scope.row.calendarType" />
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
      <ElTableColumn label="操作" align="center" width="150">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:cal-team:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:cal-team:delete']"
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
  <CalTeamForm ref="formRef" @success="handleRefresh" />
</template>
