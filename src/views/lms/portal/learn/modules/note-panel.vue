<!-- 学员学习笔记面板：记笔记、划词摘录、音视频时间点回跳 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus'

import type { LmsPortalNoteRespVO } from '@/api/lms/portal/note'

import { createNote, deleteNote, updateNote } from '@/api/lms/portal/note'
import { LmsNoteColorOptions } from '@/utils/constants'
import { formatDateTime, formatSeconds } from '@/utils/date'

defineOptions({ name: 'LmsPortalNotePanel' })

const props = defineProps<{
  enrollmentId: number // 选课编号
  lessonId?: number // 当前课时编号
  isMedia: boolean // 当前课时是否为音视频
  getCurrentTime?: () => number // 读取当前播放位置，单位：秒
  notes: LmsPortalNoteRespVO[] // 全课笔记
  activeNoteId?: number // 高亮定位的笔记编号
}>()
const emit = defineEmits<{
  refresh: [] // 笔记变更后，通知父组件重新加载
  seek: [seconds: number, lessonId: number] // 跳转到笔记关联的播放位置
}>()

const message = useMessage()

const DEFAULT_COLOR = 'yellow' // 默认高亮颜色

const scope = ref<'course' | 'lesson'>('lesson') // 笔记范围：lesson 本节，course 全课
const draftContent = ref('') // 待保存的笔记内容
const draftQuote = ref('') // 待保存的划词摘录
const draftColor = ref<string>(DEFAULT_COLOR) // 待保存摘录的高亮颜色
const linkVideoTime = ref(true) // 是否关联当前播放时间
const submitLoading = ref(false)
const editingId = ref<number>() // 编辑中的笔记编号
const editContent = ref('')
const editColor = ref<string>(DEFAULT_COLOR)
const editLoading = ref(false)
const panelRef = ref<HTMLElement>()
const inputRef = ref<InputInstance>()

const displayNotes = computed(() =>
  scope.value === 'course'
    ? props.notes
    : props.notes.filter((item) => item.lessonId === props.lessonId)
) // 按范围展示的笔记，本节笔记在前端过滤

/** 颜色对应的选项，未知颜色按默认颜色展示 */
function getColorOption(color: string) {
  return LmsNoteColorOptions.find((item) => item.value === color) ?? LmsNoteColorOptions[0]
}

/** 摘录引用块的样式：左侧彩色竖线与浅色底纹 */
function getQuoteStyle(color: string) {
  const option = getColorOption(color)
  return {
    borderLeftColor: option.color,
    backgroundColor: option.background
  }
}

/** 颜色圆点的外圈：选中时为主色粗圈，否则为浅色细圈 */
function getDotClass(active: boolean) {
  return active
    ? 'shadow-[0_0_0_2px_var(--el-color-primary)]'
    : 'shadow-[0_0_0_1px_var(--el-border-color)]'
}

/** 预填划词摘录，聚焦输入框继续记笔记 */
async function startQuoteDraft(quoteText: string, color: string) {
  scope.value = 'lesson'
  draftQuote.value = quoteText
  draftColor.value = color
  await nextTick()
  inputRef.value?.focus()
}

/** 定位到指定笔记，不在当前范围时切换到全课 */
async function locateNote(id: number) {
  if (!displayNotes.value.some((item) => item.id === id)) {
    scope.value = 'course'
  }
  await nextTick()
  const target = panelRef.value?.querySelector(`[data-note-id="${id}"]`)
  target?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

/** 清除划词摘录 */
function handleQuoteClear() {
  draftQuote.value = ''
  draftColor.value = DEFAULT_COLOR
}

/** 保存笔记 */
async function handleSubmit() {
  const content = draftContent.value.trim()
  if (!content && !draftQuote.value) {
    message.warning('请输入笔记内容')
    return
  }
  if (!props.lessonId) {
    message.warning('请先选择课时')
    return
  }
  submitLoading.value = true
  try {
    await createNote({
      enrollmentId: props.enrollmentId,
      lessonId: props.lessonId,
      content,
      quoteText: draftQuote.value,
      color: draftQuote.value ? draftColor.value : undefined,
      videoTime: props.isMedia && linkVideoTime.value ? props.getCurrentTime?.() : undefined
    })
  } finally {
    submitLoading.value = false
  }
  message.success('笔记已保存')
  draftContent.value = ''
  handleQuoteClear()
  emit('refresh')
}

/** 进入编辑 */
function handleEdit(item: LmsPortalNoteRespVO) {
  editingId.value = item.id
  editContent.value = item.content
  editColor.value = item.color || DEFAULT_COLOR
}

/** 取消编辑 */
function handleEditCancel() {
  editingId.value = undefined
}

/** 保存编辑 */
async function handleEditSave(item: LmsPortalNoteRespVO) {
  const content = editContent.value.trim()
  if (!content && !item.quoteText) {
    message.warning('请输入笔记内容')
    return
  }
  editLoading.value = true
  try {
    await updateNote({
      id: item.id,
      content,
      color: item.quoteText ? editColor.value : undefined
    })
  } finally {
    editLoading.value = false
  }
  message.success('笔记已更新')
  editingId.value = undefined
  emit('refresh')
}

/** 删除笔记 */
async function handleDelete(item: LmsPortalNoteRespVO) {
  try {
    await message.delConfirm(item.quoteText ? '确认删除该笔记？正文中的高亮将一并移除' : undefined)
  } catch {
    return
  }
  await deleteNote(item.id)
  message.success('删除成功')
  if (editingId.value === item.id) {
    editingId.value = undefined
  }
  emit('refresh')
}

/** 供父组件预填划词摘录、定位笔记 */
defineExpose({ startQuoteDraft, locateNote })
</script>

<template>
  <div ref="panelRef" data-testid="lms-note-panel">
    <!-- 范围切换 -->
    <div class="mb-12px flex items-center justify-between">
      <ElRadioGroup v-model="scope" size="small">
        <ElRadioButton value="lesson">本节笔记</ElRadioButton>
        <ElRadioButton value="course">全课笔记</ElRadioButton>
      </ElRadioGroup>
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        共 {{ displayNotes.length }} 条
      </span>
    </div>
    <!-- 录入 -->
    <div class="mb-16px">
      <div
        v-if="draftQuote"
        :style="getQuoteStyle(draftColor)"
        class="mb-8px rounded-4px border-l-4 border-l-solid px-12px py-8px"
        data-testid="lms-note-quote-draft"
      >
        <div class="mb-6px flex items-center gap-8px">
          <span class="text-12px text-[var(--el-text-color-secondary)]">划词摘录</span>
          <button
            v-for="item in LmsNoteColorOptions"
            :key="item.value"
            :class="getDotClass(draftColor === item.value)"
            :style="{ backgroundColor: item.color }"
            :title="item.label"
            class="h-16px w-16px cursor-pointer border-2 border-[var(--el-bg-color)] rounded-full border-solid p-0"
            type="button"
            @click="draftColor = item.value"
          ></button>
          <ElButton class="ml-auto" link size="small" type="info" @click="handleQuoteClear">
            <Icon icon="ep:close" />
          </ElButton>
        </div>
        <div class="line-clamp-3 whitespace-pre-wrap text-13px text-[#1f2329]">
          {{ draftQuote }}
        </div>
      </div>
      <ElInput
        ref="inputRef"
        v-model="draftContent"
        :rows="3"
        maxlength="2000"
        placeholder="记录学习心得、关键知识点..."
        show-word-limit
        type="textarea"
      />
      <div class="mt-8px flex items-center justify-between">
        <ElCheckbox v-if="isMedia" v-model="linkVideoTime">关联当前播放时间</ElCheckbox>
        <span v-else></span>
        <ElButton
          :loading="submitLoading"
          data-testid="lms-note-submit-btn"
          type="primary"
          @click="handleSubmit"
        >
          保存笔记
        </ElButton>
      </div>
    </div>
    <!-- 列表 -->
    <ElEmpty
      v-if="!displayNotes.length"
      :description="scope === 'lesson' ? '本节暂无笔记' : '暂无笔记'"
      :image-size="60"
    />
    <div
      v-for="item in displayNotes"
      :key="item.id"
      :class="
        item.id === activeNoteId
          ? 'border-[var(--el-color-primary)] shadow-[0_0_0_1px_var(--el-color-primary)]'
          : 'border-[var(--el-border-color-light)]'
      "
      :data-note-id="item.id"
      class="mb-12px rounded-4px border border-solid p-12px"
      data-testid="lms-note-item"
    >
      <div class="mb-8px flex flex-wrap items-center gap-8px">
        <ElTag v-if="scope === 'course' && item.lessonName" size="small" type="info">
          {{ item.lessonName }}
        </ElTag>
        <ElTag
          v-if="item.videoTime > 0"
          class="cursor-pointer"
          data-testid="lms-note-seek-tag"
          size="small"
          @click="emit('seek', item.videoTime, item.lessonId)"
        >
          <Icon class="mr-2px" icon="ep:video-play" />
          {{ formatSeconds(item.videoTime) }}
        </ElTag>
        <span class="ml-auto text-12px text-[var(--el-text-color-secondary)]">
          {{ formatDateTime(item.createTime) }}
        </span>
        <template v-if="editingId !== item.id">
          <ElButton link size="small" type="primary" @click="handleEdit(item)">编辑</ElButton>
          <ElButton class="!ml-0" link size="small" type="danger" @click="handleDelete(item)">
            删除
          </ElButton>
        </template>
      </div>
      <!-- 划词摘录 -->
      <div
        v-if="item.quoteText"
        :style="getQuoteStyle(editingId === item.id ? editColor : item.color)"
        class="mb-8px whitespace-pre-wrap rounded-4px border-l-4 border-l-solid px-12px py-6px text-13px text-[#1f2329]"
      >
        {{ item.quoteText }}
      </div>
      <!-- 正文 -->
      <template v-if="editingId === item.id">
        <ElInput v-model="editContent" :rows="3" maxlength="2000" show-word-limit type="textarea" />
        <div class="mt-8px flex items-center gap-8px">
          <template v-if="item.quoteText">
            <button
              v-for="option in LmsNoteColorOptions"
              :key="option.value"
              :class="getDotClass(editColor === option.value)"
              :style="{ backgroundColor: option.color }"
              :title="option.label"
              class="h-16px w-16px cursor-pointer border-2 border-[var(--el-bg-color)] rounded-full border-solid p-0"
              type="button"
              @click="editColor = option.value"
            ></button>
          </template>
          <div class="ml-auto">
            <ElButton size="small" @click="handleEditCancel">取消</ElButton>
            <ElButton
              :loading="editLoading"
              size="small"
              type="primary"
              @click="handleEditSave(item)"
            >
              保存
            </ElButton>
          </div>
        </div>
      </template>
      <div v-else-if="item.content" class="whitespace-pre-wrap break-words text-14px leading-22px">
        {{ item.content }}
      </div>
    </div>
  </div>
</template>
