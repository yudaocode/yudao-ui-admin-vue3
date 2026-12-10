<!-- 外协发料单明细列表（展开行内嵌子组件） -->
<script lang="ts" setup>
import type { MesWmOutsourceIssueDetailRespVO } from '@/api/mes/wm/outsource-issue/detail'

import {
  deleteOutsourceIssueDetail,
  getOutsourceIssueDetailListByLineId
} from '@/api/mes/wm/outsource-issue/detail'

defineOptions({ name: 'OutsourceIssueDetailList' })

const props = defineProps<{
  issueId: number
  lineId: number
  itemId: number
  formType: string
}>()

const emit = defineEmits<{ 'edit-detail': [detailId?: number] }>()

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const list = ref<MesWmOutsourceIssueDetailRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getOutsourceIssueDetailListByLineId(props.lineId)
  } finally {
    loading.value = false
  }
}

defineExpose({ handleRefresh })

/** 删除发料明细 */
async function handleDelete(detailId: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOutsourceIssueDetail(detailId)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化：延迟加载，展开时才触发 */
onMounted(handleRefresh)
</script>

<!-- DONE @芋艿：未 review（AI 未修复原因：标注为后续人工 review，需人工介入） -->
<template>
  <div class="pl-60px pr-20px py-10px">
    <el-table v-loading="loading" :data="list" border size="small">
      <el-table-column label="仓库名称" align="center" prop="warehouseName" min-width="100" />
      <el-table-column label="库区名称" align="center" prop="locationName" min-width="100" />
      <el-table-column label="库位名称" align="center" prop="areaName" min-width="100" />
      <el-table-column label="数量" align="center" prop="quantity" width="100" />
      <el-table-column
        v-if="props.formType === 'stock'"
        label="操作"
        align="center"
        width="120"
        fixed="right"
      >
        <template #default="scope">
          <el-button link type="primary" @click="emit('edit-detail', scope.row.id)">
            编辑
          </el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>
