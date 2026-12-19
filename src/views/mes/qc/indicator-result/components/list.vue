<!-- 检验结果列表子组件（嵌入 IQC 等质检单详情页） -->
<script lang="ts" setup>
import type {
  MesQcIndicatorResultPageReqVO,
  MesQcIndicatorResultRespVO
} from '@/api/mes/qc/indicator-result'

import { deleteIndicatorResult, getIndicatorResultPage } from '@/api/mes/qc/indicator-result'

import QcIndicatorResultForm from './form.vue'

defineOptions({ name: 'QcIndicatorResultList' })

const props = defineProps<{
  qcId: number
  qcType: number
}>()

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const list = ref<MesQcIndicatorResultRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesQcIndicatorResultPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  qcId: undefined,
  qcType: undefined
})
const formRef = ref<InstanceType<typeof QcIndicatorResultForm>>()

/** 刷新列表 */
async function handleRefresh() {
  if (!props.qcId) {
    return
  }
  queryParams.qcId = props.qcId
  queryParams.qcType = props.qcType
  loading.value = true
  try {
    const data = await getIndicatorResultPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增或编辑检验结果 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除检验结果 */
async function handleDelete(row: MesQcIndicatorResultRespVO) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteIndicatorResult(row.id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

watch(
  () => props.qcId,
  () => {
    queryParams.pageNo = 1
    handleRefresh()
  },
  { immediate: true }
)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 操作按钮 -->
    <el-row :gutter="10" class="mb8">
      <el-col :span="1.5">
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['mes:qc-iqc:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-col>
    </el-row>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="样品编号" align="center" prop="code" width="200" />
      <el-table-column label="物资SN" align="center" prop="sn" min-width="200" />
      <el-table-column label="备注" align="center" prop="remark" min-width="200" />
      <el-table-column label="操作" align="center" width="150" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:qc-iqc:update']"
          >
            修改
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['mes:qc-iqc:delete']"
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

    <!-- 表单弹窗 -->
    <QcIndicatorResultForm ref="formRef" :qc-id="qcId" :qc-type="qcType" @success="handleRefresh" />
  </div>
</template>
