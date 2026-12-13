<script lang="ts" setup>
import type { PmsWorkItemWorkLogSummaryRespVO } from '@/api/pms/pm/workitem/worklog'

import { getWorkItemWorkLogSummary } from '@/api/pms/pm/workitem/worklog'
import { dateTimeColumnFormatter } from '@/utils/date'
import { formatWorkHours } from '@/views/pms/pm/utils/format'

import WorkItemWorkLogForm from './worklog-form.vue'

defineOptions({ name: 'PmsWorkItemWorkLogList' })

const props = withDefaults(
  defineProps<{
    workItemId: number
    editable: boolean
    showTitle?: boolean
  }>(),
  { showTitle: true }
)
const emit = defineEmits<{ changed: [] }>()

const loading = ref(false)
const summary = ref<PmsWorkItemWorkLogSummaryRespVO>({
  actualHours: 0,
  records: []
})
const workLogFormRef = ref<InstanceType<typeof WorkItemWorkLogForm>>()

/** 加载工时汇总 */
async function loadWorkLogSummary() {
  loading.value = true
  try {
    summary.value = await getWorkItemWorkLogSummary(props.workItemId)
  } finally {
    loading.value = false
  }
}

/** 登记或编辑工时 */
function handleForm(id?: number) {
  workLogFormRef.value?.open(props.workItemId, id, summary.value.remainingHours)
}

/** 工时表单提交成功 */
async function handleFormSuccess() {
  await loadWorkLogSummary()
  emit('changed')
}

/** 工作项变化时刷新工时汇总 */
watch(() => props.workItemId, loadWorkLogSummary, { immediate: true })
</script>

<template>
  <el-divider v-if="showTitle" content-position="left">工时记录</el-divider>
  <div v-loading="loading">
    <!-- 汇总 -->
    <div class="mb-12px flex items-center justify-between">
      <el-space :size="24">
        <span>预估：{{ formatWorkHours(summary.estimatedHours) }}</span>
        <span>已登记：{{ formatWorkHours(summary.actualHours) }}</span>
        <span>剩余：{{ formatWorkHours(summary.remainingHours) }}</span>
      </el-space>
      <el-button
        v-if="editable"
        v-hasPermi="['pms:pm:work-item:update']"
        plain
        type="primary"
        @click="handleForm()"
      >
        登记工时
      </el-button>
    </div>

    <!-- 列表 -->
    <el-table :data="summary.records" max-height="260" size="small">
      <el-table-column align="center" label="投入工时" prop="actualHours" width="100">
        <template #default="scope">{{ formatWorkHours(scope.row.actualHours) }}</template>
      </el-table-column>
      <el-table-column align="center" label="登记后剩余" prop="remainingHours" width="110">
        <template #default="scope">{{ formatWorkHours(scope.row.remainingHours) }}</template>
      </el-table-column>
      <el-table-column label="说明" min-width="180" prop="description" />
      <el-table-column label="登记人" prop="creatorUserName" width="110" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        label="登记时间"
        prop="createTime"
        width="170"
      />
      <el-table-column v-if="editable" align="center" label="操作" width="70">
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:pm:work-item:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>

  <!-- 表单弹窗 -->
  <WorkItemWorkLogForm ref="workLogFormRef" @success="handleFormSuccess" />
</template>
