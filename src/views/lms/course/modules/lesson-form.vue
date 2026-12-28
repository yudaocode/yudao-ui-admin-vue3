<!-- 课时编辑表单，嵌入课程编排页右侧 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseLessonSaveReqVO } from '@/api/lms/course/lesson'

import { createLesson, getLesson, updateLesson } from '@/api/lms/course/lesson'
import { FileUpload } from '@/components/upload'
import { LMS_DICT_TYPE, LmsLessonType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'LmsCourseLessonForm' })

const props = defineProps<{
  id?: number // 课时编号，为空表示新增
  courseId: number // 课程编号
  chapterId: number // 章节编号
}>()
const emit = defineEmits<{ success: [id: number] }>()

const message = useMessage()

const ACCEPT_MAP: Record<number, string[]> = {
  [LmsLessonType.VIDEO]: ['mp4', 'webm'],
  [LmsLessonType.AUDIO]: ['mp3', 'm4a', 'wav'],
  [LmsLessonType.PDF]: ['pdf']
} // 各文件类课时允许上传的格式

const formLoading = ref(false)
const formData = ref<Partial<LmsCourseLessonSaveReqVO>>({})
const fileUploadRef = ref<InstanceType<typeof FileUpload>>()
const isMedia = computed(
  () => formData.value.type === LmsLessonType.VIDEO || formData.value.type === LmsLessonType.AUDIO
)
const isFile = computed(() => isMedia.value || formData.value.type === LmsLessonType.PDF)
const isContent = computed(
  () =>
    formData.value.type === LmsLessonType.ARTICLE || formData.value.type === LmsLessonType.HOMEWORK
)
const formRules = computed<FormRules>(() => ({
  name: [{ required: true, whitespace: true, message: '课时名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '课时类型不能为空', trigger: 'change' }],
  url: [
    { required: true, message: isFile.value ? '请上传课时文件' : '外链地址不能为空' },
    ...(formData.value.type === LmsLessonType.LINK
      ? [{ pattern: /^https?:\/\//i, message: '外链地址需以 http:// 或 https:// 开头' }]
      : [])
  ],
  content: [{ required: true, message: '正文不能为空', trigger: 'blur' }],
  duration: [
    { required: true, message: '音视频时长不能为空', trigger: 'blur' },
    { type: 'number', min: 1, message: '音视频时长需大于 0 秒', trigger: 'blur' }
  ]
}))
const formRef = ref<FormInstance>()

/** 加载课时 */
async function getDetail() {
  resetForm()
  const id = props.id
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const data = await getLesson(id)
    // 加载期间已切换课时的，丢弃旧结果
    if (id === props.id) {
      formData.value = data
    }
  } finally {
    formLoading.value = false
  }
}

/** 切换课时类型，清空与类型相关的内容 */
function handleTypeChange() {
  formData.value.url = ''
  formData.value.subtitleUrl = ''
  formData.value.content = ''
  formData.value.duration = undefined
  formRef.value?.clearValidate()
}

/** 上传文件后，读取音视频时长 */
function handleUrlChange(value: string | string[]) {
  const url = String(value ?? '')
  formData.value.url = url
  if (!url || !isMedia.value) {
    return
  }
  const media = document.createElement(
    formData.value.type === LmsLessonType.VIDEO ? 'video' : 'audio'
  )
  media.preload = 'metadata'
  media.onloadedmetadata = () => {
    if (formData.value.url === url && Number.isFinite(media.duration)) {
      formData.value.duration = Math.ceil(media.duration)
    }
    media.removeAttribute('src')
  }
  media.src = url
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // TODO @AI：涉及到 upload 都需要这个哇？如果是，是不是 agents md 都要约束相关的噢？
  if (fileUploadRef.value?.uploading) {
    message.warning('文件正在上传，请稍候')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as LmsCourseLessonSaveReqVO
    let id = data.id
    if (id) {
      await updateLesson(data)
    } else {
      id = await createLesson(data)
    }
    message.success('操作成功')
    // 发送操作成功的事件
    emit('success', id)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  // TODO @AI：这个为什么不能用 default 去约束噢？保持代码风格的一致性噢；
  formData.value = {
    courseId: props.courseId,
    chapterId: props.chapterId,
    name: '',
    type: LmsLessonType.VIDEO,
    url: '',
    subtitleUrl: '',
    content: '',
    duration: undefined,
    instructorNotes: ''
  }
  // 表单常驻页面，按类型显示的表单项会以上个课时的内容作为初始值，因此不用 resetFields
  formRef.value?.clearValidate()
}

watch(() => [props.id, props.chapterId], getDetail, { immediate: true })
</script>

<template>
  <ElForm
    ref="formRef"
    v-loading="formLoading"
    :model="formData"
    :rules="formRules"
    label-width="100px"
  >
    <ElFormItem label="课时名称" prop="name">
      <ElInput v-model="formData.name" maxlength="128" placeholder="请输入课时名称" />
    </ElFormItem>
    <ElFormItem label="课时类型" prop="type">
      <ElRadioGroup v-model="formData.type" @change="handleTypeChange">
        <ElRadio
          v-for="dict in getIntDictOptions(LMS_DICT_TYPE.LESSON_TYPE)"
          :key="dict.value"
          :value="dict.value"
        >
          {{ dict.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem v-if="isFile" label="课时文件" prop="url">
      <FileUpload
        ref="fileUploadRef"
        :key="formData.type"
        :accept="ACCEPT_MAP[formData.type!]"
        :max-size="1024"
        :model-value="formData.url"
        @update:model-value="handleUrlChange"
      />
    </ElFormItem>
    <ElFormItem v-if="formData.type === LmsLessonType.LINK" label="外链地址" prop="url">
      <ElInput v-model="formData.url" maxlength="1024" placeholder="请输入 https:// 开头的地址" />
    </ElFormItem>
    <ElFormItem v-if="isMedia" label="时长（秒）" prop="duration">
      <ElInputNumber
        v-model="formData.duration"
        :min="1"
        :precision="0"
        class="!w-full"
        controls-position="right"
        placeholder="上传后自动读取"
      />
    </ElFormItem>
    <ElFormItem v-if="formData.type === LmsLessonType.VIDEO" label="字幕文件" prop="subtitleUrl">
      <FileUpload
        :accept="['vtt']"
        :model-value="formData.subtitleUrl"
        @update:model-value="(value) => (formData.subtitleUrl = String(value ?? ''))"
      />
    </ElFormItem>
    <ElFormItem
      v-if="isContent"
      :label="formData.type === LmsLessonType.HOMEWORK ? '作业要求' : '图文正文'"
      prop="content"
    >
      <Editor v-model="formData.content" :height="400" />
    </ElFormItem>
    <ElFormItem label="讲师备注" prop="instructorNotes">
      <ElInput
        v-model="formData.instructorNotes"
        :rows="3"
        placeholder="仅管理端可见"
        type="textarea"
      />
    </ElFormItem>
    <ElFormItem>
      <ElButton
        v-hasPermi="['lms:course:update']"
        :disabled="formLoading"
        type="primary"
        @click="submitForm"
      >
        保 存
      </ElButton>
    </ElFormItem>
  </ElForm>
</template>
