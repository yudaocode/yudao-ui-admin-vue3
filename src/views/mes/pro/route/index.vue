<!-- 工艺路线列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MesProRoutePageReqVO, MesProRouteRespVO } from '@/api/mes/pro/route'

import { deleteRoute, exportRoute, getRoutePage, updateRouteStatus } from '@/api/mes/pro/route'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import RouteForm from './modules/form.vue'

defineOptions({ name: 'MesProRoute' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<MesProRouteRespVO[]>([])
const total = ref(0)
const exportLoading = ref(false)
const queryParams = reactive<MesProRoutePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof RouteForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getRoutePage(queryParams)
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

/** 打开工艺路线表单：新增、编辑或查看详情 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 切换工艺路线状态 */
async function handleStatusChange(row: MesProRouteRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要“' + text + '”“' + row.name + '”工艺路线吗?')
    // 发起状态修改
    await updateRouteStatus(row.id!, row.status!)
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 删除工艺路线 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteRoute(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出工艺路线 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportRoute(queryParams)
    download.excel(data, '工艺路线.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert
    title="【生产】工序设置、工艺流程"
    url="https://doc.iocoder.cn/mes/pro/process-route/"
  />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="路线编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入工艺路线编码"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="路线名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入工艺路线名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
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
          v-hasPermi="['mes:pro-route:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['mes:pro-route:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="路线编码" align="center" prop="code" min-width="180">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('detail', scope.row.id)">
            {{ scope.row.code }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="路线名称" align="center" prop="name" min-width="200" />
      <ElTableColumn label="路线说明" align="center" prop="description" min-width="200" />
      <ElTableColumn label="状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            @change="handleStatusChange(scope.row)"
            :disabled="!checkPermi(['mes:pro-route:update'])"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" min-width="120" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <ElTooltip
            :disabled="scope.row.status === CommonStatusEnum.DISABLE"
            content="仅停用状态，才可以操作"
            placement="top"
          >
            <span class="inline-block cursor-not-allowed">
              <ElButton
                link
                type="primary"
                @click="handleForm('update', scope.row.id)"
                v-hasPermi="['mes:pro-route:update']"
                :disabled="scope.row.status !== CommonStatusEnum.DISABLE"
              >
                编辑
              </ElButton>
            </span>
          </ElTooltip>
          <ElTooltip
            :disabled="scope.row.status === CommonStatusEnum.DISABLE"
            content="仅停用状态，才可以操作"
            placement="top"
          >
            <span class="inline-block cursor-not-allowed">
              <ElButton
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
                v-hasPermi="['mes:pro-route:delete']"
                :disabled="scope.row.status !== CommonStatusEnum.DISABLE"
              >
                删除
              </ElButton>
            </span>
          </ElTooltip>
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
  <RouteForm ref="formRef" @success="handleRefresh" />
</template>
