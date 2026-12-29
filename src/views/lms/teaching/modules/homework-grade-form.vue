<!-- 作业批改弹窗 -->
<script lang="ts" setup>
import type { LmsTeachingHomeworkDetailRespVO } from '@/api/lms/teaching/homework'

import { approveHomework, getTeachingHomework, rejectHomework } from '@/api/lms/teaching/homework'
import { HomeworkHistory } from '@/views/lms/teaching/components'

defineOptions({ name: 'LmsTeachingHomeworkGradeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const gradable = ref(false) // 是否可以批改，否则仅查看
const detail = ref<LmsTeachingHomeworkDetailRespVO>()
// TODO @AI：类似这种的格式，看看怎么优化下；
const formData = reactive<{ comment: string; score?: number }>({ comment: '', score: undefined })

/** 打开弹窗 */
async function open(id: number, canGrade: boolean) {
  gradable.value = canGrade
  detail.value = undefined
  formData.score = undefined
  formData.comment = ''
  dialogVisible.value = true
  formLoading.value = true
  try {
    detail.value = await getTeachingHomework(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 批改通过或退回重交 */
async function submitForm(approve: boolean) {
  const comment = formData.comment.trim()
  if (!approve && !comment) {
    message.warning('退回重交时，请填写评语说明原因')
    return
  }
  const id = detail.value!.homework.id
  formLoading.value = true
  try {
    // 提交请求
    if (approve) {
      await approveHomework({ id, score: formData.score ?? undefined, comment })
    } else {
      await rejectHomework({ id, comment })
    }
    message.success(approve ? '批改通过' : '已退回重交')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="gradable ? '批改作业' : '作业详情'"
    max-height="65vh"
    scroll
    width="800"
  >
    <div v-loading="formLoading" class="min-h-200px" data-testid="lms-thw-grade-dialog">
      <template v-if="detail">
        <ElDescriptions :column="2" border class="mb-16px">
          <ElDescriptionsItem label="学员">
            {{ detail.homework.nickname }}（{{ detail.homework.deptName || '无部门' }}）
          </ElDescriptionsItem>
          <ElDescriptionsItem label="课程">{{ detail.homework.courseName }}</ElDescriptionsItem>
          <ElDescriptionsItem :span="2" label="作业">
            {{ detail.homework.lessonName }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <h4 class="mb-8px font-bold">作业要求</h4>
        <div
          v-if="detail.homework.question"
          v-dompurify-html="detail.homework.question"
          class="mb-16px rounded-4px bg-[var(--el-fill-color-light)] p-12px"
        ></div>
        <h4 class="mb-12px font-bold">提交记录</h4>
        <HomeworkHistory :list="detail.histories" />
        <ElForm v-if="gradable" :model="formData" label-width="60px">
          <ElFormItem label="得分">
            <ElInputNumber
              v-model="formData.score"
              :max="100"
              :min="0"
              :precision="0"
              controls-position="right"
              placeholder="选填"
            />
          </ElFormItem>
          <ElFormItem label="评语">
            <ElInput
              v-model="formData.comment"
              :rows="4"
              maxlength="1000"
              placeholder="请输入评语，退回重交时必填"
              show-word-limit
              type="textarea"
            />
          </ElFormItem>
        </ElForm>
      </template>
    </div>
    <template #footer>
      <template v-if="gradable">
        <ElButton :disabled="formLoading" type="primary" @click="submitForm(true)">
          通 过
        </ElButton>
        <ElButton :disabled="formLoading" type="danger" @click="submitForm(false)">
          退回重交
        </ElButton>
      </template>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
