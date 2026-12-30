<!-- 改分记录的时间线 -->
<script lang="ts" setup>
import type { ExamAnswerDetailQuestionRespVO, ExamMarkRecordRespVO } from '@/api/exam/mark'

import { DICT_TYPE, ExamMarkActionTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'ExamMarkRecordTimeline' })

const dialogVisible = ref(false)
const questions = ref<ExamAnswerDetailQuestionRespVO[]>([])
const records = ref<ExamMarkRecordRespVO[]>([])

/** 打开弹窗 */
function open(questionList: ExamAnswerDetailQuestionRespVO[], recordList: ExamMarkRecordRespVO[]) {
  questions.value = questionList
  records.value = recordList
  dialogVisible.value = true
}

/** 分数变化，带正负号 */
function getDiff(record: ExamMarkRecordRespVO) {
  if (record.oldScore === undefined || record.oldScore === null) {
    return ''
  }
  const diff = Math.round((record.newScore - record.oldScore) * 100) / 100
  return diff > 0 ? `+${diff}` : `${diff}`
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="改分记录" width="560">
    <ElTimeline v-if="records.length > 0">
      <ElTimelineItem
        v-for="record in records"
        :key="record.id"
        :timestamp="formatDateTime(record.createTime)"
        placement="top"
      >
        <div class="flex flex-wrap items-center gap-8px">
          <DictTag :type="DICT_TYPE.EXAM_MARK_ACTION_TYPE" :value="record.actionType" />
          <!-- 退回重阅针对整份答卷，没有分数变化 -->
          <span v-if="record.actionType === ExamMarkActionTypeEnum.RETURN_REMARK">
            整份答卷，退回前总分 {{ record.oldScore }}
          </span>
          <template v-else>
            <span>
              第 {{ questions.find((item) => item.id === record.answerQuestionId)?.sort }} 题
            </span>
            <b>{{ record.oldScore ?? '无' }} → {{ record.newScore }}</b>
            <span
              :class="
                getDiff(record).startsWith('-')
                  ? 'text-[var(--el-color-danger)]'
                  : 'text-[var(--el-color-success)]'
              "
            >
              {{ getDiff(record) }}
            </span>
          </template>
        </div>
        <div v-if="record.reason" class="mt-6px break-words">
          <template v-if="record.actionType === ExamMarkActionTypeEnum.RETURN_REMARK">
            退回原因：
          </template>
          {{ record.reason }}
        </div>
        <div class="mt-6px text-12px text-[var(--el-text-color-secondary)]">
          操作人：{{ record.operatorUserName || '系统' }}
        </div>
      </ElTimelineItem>
    </ElTimeline>
    <ElEmpty v-else description="暂无改分记录" />
  </Dialog>
</template>
