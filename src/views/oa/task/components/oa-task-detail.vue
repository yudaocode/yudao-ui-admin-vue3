<script setup lang="ts">
import type { OaTaskRespVO } from '@/api/oa/task'
import { DICT_TYPE, OA_TASK_STATUS } from '@/utils/constants'
import { getTask as getTaskApi } from '@/api/oa/task'
import { formatDateTime, dateTimeColumnFormatter } from '@/utils/date'

import { getTaskStatusProgress } from '@/views/oa/utils'

import OaTaskFeedbackForm from './oa-task-feedback-form.vue'

defineOptions({ name: 'OaTaskDetail' })

const dialogVisible = ref(false) // 弹窗是否显示
const loading = ref(false) // 详情加载中
const task = ref<OaTaskRespVO>() // 任务详情
const detailMode = ref('published') // 详情场景
const feedbackFormRef = ref<InstanceType<typeof OaTaskFeedbackForm>>() // 反馈表单 Ref

const emit = defineEmits<{ success: [] }>()

/** 打开详情 */
async function open(id: number, mode: string) {
  dialogVisible.value = true
  detailMode.value = mode
  task.value = undefined
  await getTask(id)
}

/** 查询任务详情 */
async function getTask(id: number) {
  loading.value = true
  try {
    task.value = await getTaskApi(id)
  } finally {
    loading.value = false
  }
}

/** 打开反馈表单 */
function openFeedbackForm() {
  if (!task.value || task.value.canceled) {
    return
  }
  feedbackFormRef.value?.open(task.value, detailMode.value)
}

/** 反馈成功后刷新详情和列表 */
async function handleFeedbackSuccess() {
  emit('success')
  if (task.value?.id) {
    await getTask(task.value.id)
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="任务详情" width="900px" scroll max-height="70vh">
    <div v-loading="loading" class="flex flex-col gap-16px">
      <!-- 任务信息 -->
      <ElCard v-if="task" shadow="never">
        <template #header>
          <span class="font-bold">任务信息</span>
        </template>
        <ElDescriptions :column="2" border class="task-descriptions">
          <ElDescriptionsItem label="任务标题" :span="2">{{ task.title }}</ElDescriptionsItem>
          <ElDescriptionsItem label="发布人">{{ task.publisherUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="发布部门">{{ task.publisherDeptName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="任务类型">
            <dict-tag :type="DICT_TYPE.OA_TASK_TYPE" :value="task.type ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="总体状态">
            <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="task.status ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="开始时间">
            {{ formatDateTime(task.startTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="结束时间">
            {{ formatDateTime(task.endTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="是否置顶">
            <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="task.top ?? false" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="是否取消">
            <dict-tag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="task.canceled ?? false" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="任务描述" :span="2">
            <div class="whitespace-pre-wrap">{{ task.description }}</div>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="任务评价" :span="2">
            <div class="whitespace-pre-wrap">{{ task.comment }}</div>
          </ElDescriptionsItem>
        </ElDescriptions>

        <!-- 总体进度 -->
        <div class="mt-16px">
          <div class="mb-8px text-14px font-bold">总体进度</div>
          <ElProgress :percentage="getTaskStatusProgress(task.status)" />
        </div>
      </ElCard>

      <!-- 接收人状态 -->
      <ElCard v-if="task" shadow="never">
        <template #header>
          <span class="font-bold">接收人状态</span>
        </template>
        <ElTable :data="task.receivers || []" border>
          <ElTableColumn label="接收人" prop="userName" min-width="120" />
          <ElTableColumn label="部门" prop="deptName" min-width="120" />
          <ElTableColumn label="状态" prop="status" width="110">
            <template #default="scope">
              <dict-tag :type="DICT_TYPE.OA_TASK_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="进度" prop="status" min-width="180">
            <template #default="scope">
              <ElProgress :percentage="getTaskStatusProgress(scope.row.status)" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="更新时间"
            prop="updateTime"
            :formatter="dateTimeColumnFormatter"
            width="180"
          />
        </ElTable>
      </ElCard>

      <!-- 反馈日志 -->
      <ElCard v-if="task" shadow="never">
        <template #header>
          <div class="flex items-center justify-between">
            <span class="font-bold">反馈日志</span>
            <ElButton
              v-if="!task.canceled"
              type="primary"
              :disabled="
                loading ||
                (detailMode !== 'published' &&
                  (task.receiverStatus ?? OA_TASK_STATUS.NEW) >= OA_TASK_STATUS.SUBMITTED)
              "
              @click="openFeedbackForm"
            >
              <Icon icon="ep:plus" /> 新增反馈
            </ElButton>
          </div>
        </template>
        <ElTable :data="task.logs || []" border>
          <ElTableColumn label="反馈人" prop="userName" width="120" />
          <ElTableColumn label="任务状态" prop="status" width="110">
            <template #default="scope">
              <dict-tag
                v-if="scope.row.status"
                :type="DICT_TYPE.OA_TASK_STATUS"
                :value="scope.row.status"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="反馈内容" prop="content" min-width="260">
            <template #default="scope">
              <div class="whitespace-pre-wrap break-words">{{ scope.row.content }}</div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="反馈时间"
            prop="createTime"
            :formatter="dateTimeColumnFormatter"
            width="180"
          />
        </ElTable>
      </ElCard>
    </div>
  </Dialog>
  <!-- 新增反馈弹窗，与详情分离 -->
  <OaTaskFeedbackForm v-if="dialogVisible" ref="feedbackFormRef" @success="handleFeedbackSuccess" />
</template>

<style scoped>
.task-descriptions :deep(.el-descriptions__label) {
  width: 100px;
  white-space: nowrap;
}
</style>
