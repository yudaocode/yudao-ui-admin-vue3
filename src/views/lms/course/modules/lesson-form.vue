<!-- 课时编辑表单，嵌入课程编排页右侧 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseLessonSaveReqVO } from '@/api/lms/course/lesson'

import { createLesson, getLesson, updateLesson } from '@/api/lms/course/lesson'
import { FileUpload } from '@/components/upload'
import { HTTP_URL_REGEX } from '@/utils'
import { DICT_TYPE, LmsLessonTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'LmsCourseLessonForm' })

const props = defineProps<{
  id?: number // 课时编号，为空表示新增
  courseId: number // 课程编号
  chapterId: number // 章节编号
  sortChanged?: boolean // 大纲是否有未保存的排序
}>()
const emit = defineEmits<{
  close: [] // 课时不存在或加载失败
  success: [id: number] // 保存成功，返回课时编号
}>()

const message = useMessage()

const ACCEPT_MAP: Record<number, string[]> = {
  [LmsLessonTypeEnum.VIDEO]: ['mp4', 'webm'],
  [LmsLessonTypeEnum.AUDIO]: ['mp3', 'm4a', 'wav'],
  [LmsLessonTypeEnum.PDF]: ['pdf']
} // 各文件类课时允许上传的格式

const formLoading = ref(false)
const defaultData: Partial<LmsCourseLessonSaveReqVO> = {
  name: '',
  type: LmsLessonTypeEnum.VIDEO,
  url: '',
  content: '',
  duration: undefined,
  instructorNotes: ''
}
const formData = ref<Partial<LmsCourseLessonSaveReqVO>>({ ...defaultData })
const isMedia = computed(
  () =>
    formData.value.type === LmsLessonTypeEnum.VIDEO ||
    formData.value.type === LmsLessonTypeEnum.AUDIO
)
const isFile = computed(() => isMedia.value || formData.value.type === LmsLessonTypeEnum.PDF)
const isContent = computed(
  () =>
    formData.value.type === LmsLessonTypeEnum.ARTICLE ||
    formData.value.type === LmsLessonTypeEnum.HOMEWORK
)
const formRules = computed<FormRules>(() => ({
  name: [{ required: true, whitespace: true, message: '课时名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '课时类型不能为空', trigger: 'change' }],
  url: [
    {
      required: true,
      whitespace: true,
      message: isFile.value ? '请上传课时文件' : '外链地址不能为空'
    },
    ...(formData.value.type === LmsLessonTypeEnum.LINK
      ? [{ pattern: HTTP_URL_REGEX, message: '外链地址需以 http:// 或 https:// 开头' }]
      : [])
  ],
  content: [{ required: true, whitespace: true, message: '正文不能为空', trigger: 'blur' }],
  duration: [
    { required: true, message: '音视频时长不能为空', trigger: 'blur' },
    { type: 'number', min: 1, message: '音视频时长需大于 0 秒', trigger: 'blur' }
  ]
}))
const formRef = ref<FormInstance>()
let unmounted = false // 组件已卸载时，不再回写结果或关闭表单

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
    if (unmounted) {
      return
    }
    if (!data) {
      message.error('课时不存在或已删除')
      emit('close')
      return
    }
    formData.value = data
  } catch (error) {
    // 关闭表单，避免停留在新增状态，保存时误建课时
    if (!unmounted) {
      emit('close')
    }
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 切换课时类型，清空与类型相关的内容 */
function handleTypeChange() {
  formData.value.url = ''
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
    formData.value.type === LmsLessonTypeEnum.VIDEO ? 'video' : 'audio'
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
  // 保存成功后会刷新大纲，有未保存的排序时先提示保存，避免丢失
  if (props.sortChanged) {
    message.warning('大纲顺序有调整，请先保存排序')
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求；编辑期间课时可能已拖到其它章节，以父组件传入的章节为准
    const data = { ...formData.value, chapterId: props.chapterId } as LmsCourseLessonSaveReqVO
    let id = data.id
    if (id) {
      await updateLesson(data)
    } else {
      id = await createLesson(data)
    }
    message.success('操作成功')
    emit('success', id)
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData, courseId: props.courseId, chapterId: props.chapterId }
  formRef.value?.clearValidate()
}

/** 初始化 */
onMounted(getDetail)
onUnmounted(() => {
  unmounted = true
})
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
          v-for="dict in getIntDictOptions(DICT_TYPE.LMS_LESSON_TYPE)"
          :key="dict.value"
          :value="dict.value"
        >
          {{ dict.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem v-if="isFile" label="课时文件" prop="url">
      <FileUpload
        :key="formData.type"
        :accept="ACCEPT_MAP[formData.type!]"
        :max-size="1024"
        :model-value="formData.url"
        @update:model-value="handleUrlChange"
      />
    </ElFormItem>
    <ElFormItem v-if="formData.type === LmsLessonTypeEnum.LINK" label="外链地址" prop="url">
      <ElInput v-model="formData.url" maxlength="1024" placeholder="请输入 https:// 开头的地址" />
    </ElFormItem>
    <ElFormItem v-if="isMedia" label="时长" prop="duration">
      <template #label>
        <Tooltip message="单位：秒" title="时长" />
      </template>
      <ElInputNumber
        v-model="formData.duration"
        :min="1"
        :precision="0"
        class="!w-full"
        controls-position="right"
        placeholder="上传后自动读取"
      />
    </ElFormItem>
    <ElFormItem
      v-if="isContent"
      :label="formData.type === LmsLessonTypeEnum.HOMEWORK ? '作业要求' : '图文正文'"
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
