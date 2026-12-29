<!-- 学员作业提交面板 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPortalHomeworkRespVO } from '@/api/lms/portal/homework'

import { getMyHomework, submitHomework } from '@/api/lms/portal/homework'
import { FileUpload } from '@/components/upload'
import { cloneDeep } from '@/utils'
import { HomeworkHistory } from '@/views/lms/teaching/components'
import { buildAttachment } from '@/views/lms/utils'

defineOptions({ name: 'LmsPortalHomeworkPanel' })

const props = defineProps<{
  enrollmentId: number // 选课编号
  lessonId: number // 作业课时编号
}>()

const message = useMessage()

const loading = ref(false)
const homework = ref<LmsPortalHomeworkRespVO>()
const defaultData = {
  content: '', // 作业内容
  urls: [] as string[] // 附件地址
}
const formData = ref(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  content: [
    {
      validator: (_rule, value, callback) =>
        callback(
          Boolean(value && /\S/.test(value)) || formData.value.urls.length > 0
            ? undefined
            : new Error('请填写作业内容或上传附件')
        ),
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
const fileSizeMap = new Map<string, number>() // 附件大小，键为文件访问地址

/** 加载作业 */
async function getDetail() {
  loading.value = true
  try {
    homework.value = await getMyHomework(props.enrollmentId, props.lessonId)
  } finally {
    loading.value = false
  }
}

/** 记录刚上传附件的大小 */
function handleFileSizeChange(fileSize?: number) {
  const url = formData.value.urls.find((item) => !fileSizeMap.has(item))
  if (url && fileSize) {
    fileSizeMap.set(url, fileSize)
  }
}

/** 提交作业 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  loading.value = true
  try {
    // 提交请求
    await submitHomework({
      enrollmentId: props.enrollmentId,
      lessonId: props.lessonId,
      content: formData.value.content,
      attachments: formData.value.urls.map((url) => ({
        ...buildAttachment(url),
        fileSize: fileSizeMap.get(url)
      }))
    })
    message.success('提交成功，请等待讲师批改')
    resetForm()
    await getDetail()
  } finally {
    loading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <div v-loading="loading">
    <template v-if="homework?.histories.length">
      <ElDivider content-position="left">提交记录</ElDivider>
      <HomeworkHistory :list="homework.histories" />
    </template>
    <template v-if="homework?.canSubmit">
      <ElDivider content-position="left">
        {{ homework.latest ? '重新提交' : '提交作业' }}
      </ElDivider>
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="80px">
        <ElFormItem label="作业内容" prop="content">
          <ElInput
            v-model="formData.content"
            :rows="6"
            maxlength="20000"
            placeholder="请输入作业内容"
            show-word-limit
            type="textarea"
          />
        </ElFormItem>
        <ElFormItem label="作业附件" prop="urls">
          <FileUpload
            v-model="formData.urls"
            :accept="[
              'pdf',
              'doc',
              'docx',
              'xls',
              'xlsx',
              'ppt',
              'pptx',
              'zip',
              'jpg',
              'jpeg',
              'png'
            ]"
            :max-number="10"
            :max-size="50"
            @update:file-size="handleFileSizeChange"
          />
        </ElFormItem>
        <ElFormItem>
          <ElButton :disabled="loading" type="primary" @click="submitForm">提交作业</ElButton>
        </ElFormItem>
      </ElForm>
    </template>
  </div>
</template>
