<!-- 作业批改弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  LmsTeachingHomeworkApproveReqVO,
  LmsTeachingHomeworkDetailRespVO,
  LmsTeachingHomeworkRejectReqVO
} from '@/api/lms/teaching/homework'

import { approveHomework, getTeachingHomework, rejectHomework } from '@/api/lms/teaching/homework'
import { HomeworkHistory } from '@/views/lms/teaching/components'

defineOptions({ name: 'LmsTeachingHomeworkGradeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const gradable = ref(false) // 是否可以批改，否则仅查看
const title = computed(() => (gradable.value ? '批改作业' : '作业详情'))
const formLoading = ref(false)
const commentRequired = ref(false) // 评语是否必填，仅退回重交时必填
const detailData = ref<LmsTeachingHomeworkDetailRespVO>()
const defaultData: Partial<LmsTeachingHomeworkApproveReqVO> = {
  id: undefined,
  score: undefined,
  comment: ''
}
const formData = ref<Partial<LmsTeachingHomeworkApproveReqVO>>({ ...defaultData })
const formRules = computed<FormRules>(() => ({
  comment: [
    {
      required: commentRequired.value,
      whitespace: commentRequired.value,
      message: '退回重交时，评语不能为空',
      trigger: 'blur'
    }
  ]
}))
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id: number, canGrade: boolean) {
  resetForm()
  formData.value.id = id
  gradable.value = canGrade
  detailData.value = undefined
  dialogVisible.value = true
  formLoading.value = true
  try {
    detailData.value = await getTeachingHomework(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 批改通过或退回重交 */
async function submitForm(approve: boolean) {
  // 校验表单；先切换评语是否必填，等规则生效后再校验
  commentRequired.value = !approve
  await nextTick()
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求；带上看到的提交时间，学员期间修改过作业时由服务端拒绝，避免盲批
    const data = { ...formData.value, submitTime: detailData.value?.homework.submitTime }
    if (approve) {
      await approveHomework(data as LmsTeachingHomeworkApproveReqVO)
    } else {
      await rejectHomework(data as LmsTeachingHomeworkRejectReqVO)
    }
    message.success(approve ? '批改通过' : '已退回重交')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  commentRequired.value = false
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开作业批改弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="800">
    <div v-loading="formLoading" class="min-h-200px" data-testid="lms-thw-grade-dialog">
      <template v-if="detailData">
        <ElDescriptions :column="2" border class="mb-16px">
          <ElDescriptionsItem label="学员">
            {{ detailData.homework.nickname }}
            <template v-if="detailData.homework.deptName">
              （{{ detailData.homework.deptName }}）
            </template>
          </ElDescriptionsItem>
          <ElDescriptionsItem label="课程">{{ detailData.homework.courseName }}</ElDescriptionsItem>
          <ElDescriptionsItem :span="2" label="作业">
            {{ detailData.homework.lessonName }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <h4 class="mb-8px font-bold">作业要求</h4>
        <div
          v-if="detailData.homework.question"
          v-dompurify-html="detailData.homework.question"
          class="mb-16px rounded-4px bg-[var(--el-fill-color-light)] p-12px"
        ></div>
        <h4 class="mb-12px font-bold">提交记录</h4>
        <HomeworkHistory :list="detailData.histories" />
        <ElAlert
          v-if="gradable && detailData.completeOnSubmit"
          :closable="false"
          class="mb-16px"
          data-testid="lms-thw-complete-on-submit-alert"
          show-icon
          title="本作业为提交即完课模式，学员提交即已完成本节，仅支持评分与评语反馈，不支持退回重交"
          type="info"
        />
        <ElForm
          v-if="gradable"
          ref="formRef"
          :model="formData"
          :rules="formRules"
          :validate-on-rule-change="false"
          label-width="60px"
        >
          <ElFormItem label="得分" prop="score">
            <ElInputNumber
              v-model="formData.score"
              :max="100"
              :min="0"
              :precision="0"
              class="!w-full"
              controls-position="right"
              placeholder="选填"
            />
          </ElFormItem>
          <ElFormItem label="评语" prop="comment">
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
        <ElButton
          v-if="!detailData?.completeOnSubmit"
          :disabled="formLoading"
          type="danger"
          @click="submitForm(false)"
        >
          退回重交
        </ElButton>
      </template>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
