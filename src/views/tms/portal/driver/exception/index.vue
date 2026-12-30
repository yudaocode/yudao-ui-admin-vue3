<!-- 司机端异常上报列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  DriverPortalExceptionPageReqVO,
  DriverPortalExceptionPageRespVO
} from '@/api/tms/portal/driver/exception'

import { getDriverExceptionPage } from '@/api/tms/portal/driver/exception'
import { DICT_TYPE, TmsDriverExceptionProgressOptions } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import DriverExceptionDetail from './modules/detail.vue'
import DriverExceptionForm from './modules/form.vue'

defineOptions({ name: 'TmsDriverPortalException' })

const loading = ref(true)
const list = ref<DriverPortalExceptionPageRespVO[]>([])
const total = ref(0)
const queryParams = reactive<DriverPortalExceptionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  progress: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DriverExceptionForm>>()
const detailRef = ref<InstanceType<typeof DriverExceptionDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDriverExceptionPage(queryParams)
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

/** 上报异常 */
function handleForm() {
  return formRef.value?.open()
}

/** 查看异常详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="处理进度" prop="progress">
        <ElSelect
          v-model="queryParams.progress"
          class="!w-240px"
          clearable
          placeholder="请选择处理进度"
        >
          <ElOption
            v-for="item in TmsDriverExceptionProgressOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['tms:portal-driver-exception:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          上报异常
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      v-loading="loading"
      :data="list"
      :stripe="true"
      empty-text="暂无上报记录，账号绑定司机后才能查看"
    >
      <ElTableColumn align="center" label="异常单号" prop="exceptionNo" min-width="180">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">
            {{ row.exceptionNo }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="派车单号" prop="tripNo" min-width="180" />
      <ElTableColumn align="center" label="异常类型" prop="exceptionType" width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="row.exceptionType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="处理进度" prop="portalProgress" width="120" />
      <ElTableColumn align="center" label="上报时间" prop="occurTime" width="180">
        <template #default="{ row }">
          {{ formatDateTime(row.occurTime) }}
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 上报异常 -->
  <DriverExceptionForm ref="formRef" @success="handleRefresh" />
  <!-- 异常详情 -->
  <DriverExceptionDetail ref="detailRef" />
</template>
