<!-- 课时编辑表单，嵌入课程编排页右侧 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { Editor as TinymceEditor } from 'tinymce'

import type { LmsCourseLessonSaveReqVO } from '@/api/lms/course/lesson'

import { useEventListener } from '@vueuse/core'

import { createLesson, getLesson, updateLesson } from '@/api/lms/course/lesson'
import { FileUpload } from '@/components/upload'
import { HTTP_URL_REGEX } from '@/utils'
import { DICT_TYPE, LmsLessonTypeEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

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
  instructorNotes: '',
  published: true,
  preview: false,
  completeOnSubmit: false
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
const isDwell = computed(
  () => !isMedia.value && formData.value.type !== LmsLessonTypeEnum.HOMEWORK
) // PDF、图文、外链课时，可设置最低停留时长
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
  duration: isMedia.value
    ? [
        { required: true, message: '音视频时长不能为空', trigger: 'blur' },
        { type: 'number', min: 1, message: '音视频时长需大于 0 秒', trigger: 'blur' }
      ]
    : [{ type: 'number', min: 0, message: '最低停留时长不能小于 0 秒', trigger: 'blur' }]
}))
const formRef = ref<FormInstance>()
const isDirty = ref(false) // 是否有未保存的修改
const lastSavedTime = ref('') // 最近一次保存成功的时间
const editorOptions = {
  setup: (editor: TinymceEditor) => {
    editor.on('keydown', handleKeydown, true)
  }
} // 正文在 iframe 中，按键不会冒泡到 window，需单独监听；且要先于编辑器自带的 Ctrl+S 执行，它会原生提交表单、刷新页面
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
    formData.value = {
      ...data,
      published: data.published ?? true,
      preview: data.preview ?? false,
      completeOnSubmit: data.completeOnSubmit ?? false
    }
    isDirty.value = false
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
  // 作业需选课后提交，不支持试看；提交即完课仅作业可用
  if (formData.value.type === LmsLessonTypeEnum.HOMEWORK) {
    formData.value.preview = false
  } else {
    formData.value.completeOnSubmit = false
  }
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
  // 提交前清除标记，请求期间的新修改会重新标记为未保存
  isDirty.value = false
  try {
    // 提交请求；编辑期间课时可能已拖到其它章节，以父组件传入的章节为准
    const data = { ...formData.value, chapterId: props.chapterId } as LmsCourseLessonSaveReqVO
    let id = data.id
    if (id) {
      await updateLesson(data)
    } else {
      id = await createLesson(data)
      // 回写编号，避免大纲刷新完成前再次保存时重复新增
      formData.value.id = id
      isDirty.value = false
    }
    lastSavedTime.value = formatDate(new Date(), 'HH:mm:ss')
    message.success('操作成功')
    emit('success', id)
  } catch (error) {
    isDirty.value = true
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 按 Ctrl+S 或 ⌘S 时保存课时 */
function handleKeydown(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') {
    return
  }
  event.preventDefault()
  if (event.repeat || formLoading.value || !checkPermi(['lms:course:update'])) {
    return
  }
  // 数字输入框失焦后才写回表单，先失焦再恢复，避免丢失正在输入的时长
  const input = document.activeElement
  if (input instanceof HTMLInputElement) {
    input.blur()
    input.focus()
  }
  submitForm()
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData, courseId: props.courseId, chapterId: props.chapterId }
  isDirty.value = false
  formRef.value?.clearValidate()
}

/** 表单变化时标记为未保存；同步执行，加载回填后才能立即清除标记 */
watch(formData, () => (isDirty.value = true), { deep: true, flush: 'sync' })

useEventListener(window, 'keydown', handleKeydown)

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
    :validate-on-rule-change="false"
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
      <Editor v-model="formData.content" :height="400" :options="editorOptions" />
    </ElFormItem>
    <ElFormItem v-if="isDwell" label="最低停留" prop="duration">
      <template #label>
        <Tooltip message="单位：秒，防止学员秒点完课，0 或留空表示不限制" title="最低停留" />
      </template>
      <ElInputNumber
        v-model="formData.duration"
        :min="0"
        :precision="0"
        class="!w-full"
        controls-position="right"
        data-testid="lms-lesson-dwell-input"
        placeholder="0 表示不限制"
      />
    </ElFormItem>
    <ElFormItem label="发布状态" prop="published">
      <ElSwitch
        v-model="formData.published"
        active-text="已发布"
        data-testid="lms-lesson-published-switch"
        inactive-text="草稿"
      />
      <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
        草稿仅管理端可见，不影响已选学员进度
      </span>
    </ElFormItem>
    <ElFormItem
      v-if="formData.type === LmsLessonTypeEnum.HOMEWORK"
      label="提交即完课"
      prop="completeOnSubmit"
    >
      <ElSwitch
        v-model="formData.completeOnSubmit"
        active-text="提交即完课"
        data-testid="lms-lesson-complete-on-submit-switch"
        inactive-text="批改通过"
      />
      <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
        开启后提交作业即算完课，讲师仅可评分评语不可退回；已有学习记录后不可修改
      </span>
    </ElFormItem>
    <ElFormItem
      v-if="formData.type !== LmsLessonTypeEnum.HOMEWORK"
      label="未选课试看"
      prop="preview"
    >
      <ElSwitch
        v-model="formData.preview"
        active-text="允许"
        data-testid="lms-lesson-preview-switch"
        inactive-text="关闭"
      />
      <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
        开启后，未选课学员可在选课中心免费试看本节
      </span>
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
      <span
        v-hasPermi="['lms:course:update']"
        class="ml-12px text-12px text-[var(--el-text-color-secondary)]"
        data-testid="lms-lesson-save-status"
      >
        <span v-if="isDirty" class="text-[var(--el-color-warning)]">
          有未保存修改（支持 Ctrl+S 快捷保存）
        </span>
        <span v-else-if="lastSavedTime" class="text-[var(--el-color-success)]">
          已保存 {{ lastSavedTime }}（支持 Ctrl+S）
        </span>
        <template v-else>支持 Ctrl+S 快捷保存</template>
      </span>
    </ElFormItem>
  </ElForm>
</template>
