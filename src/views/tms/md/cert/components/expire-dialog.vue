<!-- 证照到期预警弹窗：承运商、车辆、司机共用 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TmsCertExpirePageReqVO, TmsCertExpireRespVO } from '@/api/tms/md/cert'

import { getCertExpirePage } from '@/api/tms/md/cert'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import CertStateTag from './state-tag.vue'

defineOptions({ name: 'TmsCertExpireDialog' })
const emit = defineEmits<{ handle: [row: TmsCertExpireRespVO] }>()

const dialogVisible = ref(false)
const loading = ref(true)
const list = ref<TmsCertExpireRespVO[]>([])
const total = ref(0)
const queryParams = reactive<TmsCertExpirePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  ownerType: undefined,
  certificateType: undefined,
  state: undefined,
  includeDisabled: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCertExpirePage(queryParams)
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

/** 打开弹窗，默认筛选当前归属类型 */
function open(ownerType?: number) {
  dialogVisible.value = true
  queryParams.ownerType = ownerType
  queryParams.certificateType = undefined
  queryParams.state = undefined
  queryParams.includeDisabled = false
  handleQuery()
}

/** 供父组件打开证照到期预警弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="960px" title="证照到期预警">
    <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="80px">
      <ElFormItem label="对象类型" prop="ownerType">
        <ElSelect
          v-model="queryParams.ownerType"
          class="!w-240px"
          clearable
          placeholder="请选择对象类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CERT_OWNER_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="证照类型" prop="certificateType">
        <ElSelect
          v-model="queryParams.certificateType"
          class="!w-240px"
          clearable
          placeholder="请选择证照类型"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CERT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="证照状态" prop="state">
        <ElSelect
          v-model="queryParams.state"
          class="!w-240px"
          clearable
          placeholder="请选择证照状态"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CERT_STATE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="含停用" prop="includeDisabled">
        <ElSwitch v-model="queryParams.includeDisabled" />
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
      </ElFormItem>
    </ElForm>
    <ElTable v-loading="loading" :data="list" border>
      <ElTableColumn align="center" label="对象类型" prop="ownerType" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_CERT_OWNER_TYPE" :value="row.ownerType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="名称" prop="ownerName" min-width="140" />
      <ElTableColumn align="center" label="证照类型" prop="certificateType" width="160">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.TMS_CERT_TYPE" :value="row.certificateType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="证号/保单号" prop="certificateNo" min-width="140" />
      <ElTableColumn align="center" label="到期日期" prop="expireDate" width="110" />
      <ElTableColumn align="center" label="状态" width="170">
        <template #default="{ row }">
          <CertStateTag :remain-days="row.remainDays" :state="row.state" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="操作" width="90">
        <template #default="{ row }">
          <ElButton
            v-if="row.ownerType === queryParams.ownerType"
            v-hasPermi="['tms:cert:create', 'tms:cert:update']"
            link
            type="primary"
            @click="emit('handle', row)"
          >
            去处理
          </ElButton>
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
  </Dialog>
</template>
