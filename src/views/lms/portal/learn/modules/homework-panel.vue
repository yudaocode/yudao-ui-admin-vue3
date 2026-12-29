<!-- 学员作业提交面板 -->
<script lang="ts" setup>
import type { LmsPortalHomeworkRespVO } from '@/api/lms/portal/learn'

import { getMyHomework, submitHomework } from '@/api/lms/portal/learn'
import { FileUpload } from '@/components/upload'
import { HomeworkHistory } from '@/views/lms/teaching/components'
import { buildAttachment } from '@/views/lms/utils'

defineOptions({ name: 'LmsPortalHomeworkPanel' })

const props = defineProps<{ enrollmentId: number; lessonId: number }>()

const message = useMessage()

const loading = ref(false)
const homework = ref<LmsPortalHomeworkRespVO>()
const formData = ref<{ content: string; urls: string[] }>({ content: '', urls: [] })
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
  const content = formData.value.content.trim()
  if (!content && !formData.value.urls.length) {
    message.warning('请填写作业内容或上传附件')
    return
  }
  loading.value = true
  try {
    // 提交请求
    await submitHomework({
      enrollmentId: props.enrollmentId,
      lessonId: props.lessonId,
      content,
      attachments: formData.value.urls.map((url) => ({
        ...buildAttachment(url),
        fileSize: fileSizeMap.get(url)
      }))
    })
    message.success('提交成功，请等待讲师批改')
    formData.value = { content: '', urls: [] }
    await getDetail()
  } finally {
    loading.value = false
  }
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
      <ElInput
        v-model="formData.content"
        :rows="6"
        class="mb-12px"
        maxlength="20000"
        placeholder="请输入作业内容"
        show-word-limit
        type="textarea"
      />
      <FileUpload
        :accept="['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'zip', 'jpg', 'jpeg', 'png']"
        :max-number="10"
        :max-size="50"
        :model-value="formData.urls"
        @update:file-size="handleFileSizeChange"
        @update:model-value="(value) => (formData.urls = value as string[])"
      />
      <ElButton :disabled="loading" class="mt-12px" type="primary" @click="submitForm">
        提交作业
      </ElButton>
    </template>
  </div>
</template>
