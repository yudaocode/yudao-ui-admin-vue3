<template>
  <div
    v-loading="loading"
    class="min-h-480px min-w-0 flex flex-1 flex-col overflow-hidden rounded-6px border border-[var(--el-border-color-light)] border-solid"
  >
    <!-- 未选中 -->
    <el-empty v-if="!file" description="请选择左侧文件" />
    <!-- 选中目录 -->
    <el-empty
      v-else-if="file.type === AiSkillFileTypeEnum.DIRECTORY"
      :description="`目录[${file.name}]下可新建文件或子目录`"
    />
    <!-- 选中文件 -->
    <template v-else>
      <div
        class="flex flex-wrap items-center justify-between gap-8px px-12px py-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid"
      >
        <span class="flex items-center gap-8px font-600">
          {{ file.name }}
          <el-tag v-if="file.fileType" size="small">{{ file.fileType }}</el-tag>
          <el-tag v-if="file.locked" size="small" type="warning">固定</el-tag>
          <el-tag v-if="dirty" size="small" type="danger">未保存</el-tag>
        </span>
        <!-- 间距统一由 gap 控制：el-button 自带相邻按钮的左外边距，局部清掉，避免叠加 -->
        <div class="flex flex-wrap items-center gap-12px">
          <el-radio-group v-if="isMarkdown" v-model="editorMode">
            <el-radio-button value="edit">编辑</el-radio-button>
            <el-radio-button value="preview">预览</el-radio-button>
          </el-radio-group>
          <!-- AI 草稿：生成整篇，或优化 / 改写当前内容；只读（市场查看）时不展示 -->
          <el-button
            v-if="!readonly && isSkillMd"
            v-hasPermi="['ai1:skill:update']"
            class="!ml-0"
            @click="handleOpenDraft('generate')"
          >
            <Icon icon="ep:magic-stick" class="mr-5px" /> AI 生成
          </el-button>
          <el-button
            v-if="!readonly && isSkillMd"
            v-hasPermi="['ai1:skill:update']"
            class="!ml-0"
            :disabled="!content.trim()"
            @click="handleOpenDraft('optimize')"
          >
            <Icon icon="ep:edit-pen" class="mr-5px" /> AI 优化 / 改写
          </el-button>
          <el-button
            type="primary"
            class="!ml-0"
            :loading="saving"
            v-if="!readonly"
            v-hasPermi="['ai1:skill:update']"
            @click="handleSave"
          >
            保存内容（{{ saveShortcut }}）
          </el-button>
        </div>
      </div>
      <div v-show="editorMode === 'edit'" class="flex-1 p-10px">
        <el-input
          v-model="content"
          type="textarea"
          :maxlength="16777215"
          :rows="editorRows"
          :input-style="{ fontFamily: 'monospace', fontSize: '13px', lineHeight: 1.6 }"
          spellcheck="false"
          :readonly="readonly"
          @input="handleInput"
        />
      </div>
      <!-- Markdown 预览：MarkdownView 正文默认 16px，缩放到与编辑区接近的字号；去掉首块的上外边距，贴近头部 -->
      <div
        v-if="editorMode === 'preview'"
        class="max-h-[calc(100vh-260px)] flex-1 overflow-auto px-16px pb-12px pt-8px [zoom:0.85] [&_.markdown-view>*:first-child]:mt-0"
      >
        <!-- SKILL.md 头信息：按纯文本逐行展示，避免 name、description 被 Markdown 解析成标题 -->
        <div
          v-if="preview.frontmatter !== null"
          class="mb-12px whitespace-pre-wrap break-words rounded-4px border border-solid border-[var(--el-color-primary-light-7)] bg-[var(--el-color-primary-light-9)] px-12px py-8px font-mono text-14px leading-22px"
          v-text="preview.frontmatter"
        ></div>
        <MarkdownView :content="preview.body" />
      </div>
    </template>
  </div>

  <!-- 表单弹窗：AI 生成、优化 / 改写 SKILL.md 草稿 -->
  <SkillDraftForm v-if="skillId" ref="draftFormRef" :skill-id="skillId" @apply="handleApplyDraft" />
</template>
<script setup lang="ts">
import MarkdownView from '@/components/MarkdownView/index.vue'
import type { AiSkillFileRespVO } from '@/api/ai1/skill'
import { getSkillFile, updateSkillFileContent } from '@/api/ai1/skill'
import { AiSkillFileTypeEnum } from '@/views/ai1/utils/constants'
import SkillDraftForm from './draft-form.vue'

/** AI 技能文件编辑器：按文件暂存未保存的修改，切换文件不丢失；支持保存快捷键 */
defineOptions({ name: 'AiSkillFileEditor' })

const props = defineProps<{
  file?: AiSkillFileRespVO // 选中的节点
  readonly?: boolean // 是否只读
  defaultPreview?: boolean // 切换到 Markdown 文件时是否默认预览
  skillId?: number // 技能编号，AI 生成草稿使用
  drafts: Record<number, string> // 各文件未保存的内容，由父页面持有，key 为文件编号
}>()
const emit = defineEmits<{
  saved: [id: number] // 文件保存成功
}>()

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(false) // 内容的加载中
const saving = ref(false) // 保存的加载中
const content = ref('') // 编辑器内容
const editorMode = ref<'edit' | 'preview'>('edit') // 编辑模式：edit - 编辑；preview - 预览
const originals = reactive<Record<number, string>>({}) // 各文件已加载或已保存的内容
const draftFormRef = ref() // AI 草稿表单 Ref

/** 保存快捷键提示 */
const saveShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘S' : 'Ctrl+S'
/** 是否为 Markdown 文件 */
const isMarkdown = computed(() => props.file?.fileType === 'md')
/** 是否为根级 SKILL.md */
const isSkillMd = computed(() => props.file?.parentId === 0 && props.file?.name === 'SKILL.md')
/** 预览内容：根级 SKILL.md 文首有完整的 --- 头信息时拆出单独展示（兼容 BOM、CRLF），其余作为 Markdown 正文 */
const preview = computed<{ frontmatter: string | null; body: string }>(() => {
  const match = isSkillMd.value
    ? content.value.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/)
    : null
  if (!match) {
    return { frontmatter: null, body: content.value }
  }
  return {
    frontmatter: match[1].replace(/\r\n/g, '\n'),
    body: content.value.slice(match[0].length)
  }
})
/** 当前文件是否有未保存的修改 */
const dirty = computed(() => !!props.file && props.file.id in props.drafts)
/** 预览中改名为非 Markdown 文件时，回到编辑模式，避免编辑区被隐藏 */
watch(isMarkdown, (value) => {
  if (!value) {
    editorMode.value = 'edit'
  }
})
/** 编辑框行数 */
const editorRows = Math.max(18, Math.floor((window.innerHeight - 320) / 22))

/** 记录修改：与已保存内容不同则暂存，相同则清除暂存 */
const markDraft = (id: number, value: string) => {
  if (value !== originals[id]) {
    props.drafts[id] = value
  } else {
    delete props.drafts[id]
  }
}

/** 输入时暂存 */
const handleInput = (value: string) => {
  if (props.file) {
    markDraft(props.file.id, value)
  }
}

/** 加载文件内容：已有暂存的内容优先 */
const loadContent = async (id: number) => {
  loading.value = true
  try {
    const data = await getSkillFile(id)
    originals[id] = data.content ?? ''
    if (props.file?.id === id) {
      content.value = id in props.drafts ? props.drafts[id] : originals[id]
    }
  } finally {
    loading.value = false
  }
}

/** 监听选中节点，切换文件时加载内容 */
watch(
  () => props.file?.id,
  (id) => {
    editorMode.value = props.defaultPreview && isMarkdown.value ? 'preview' : 'edit'
    content.value = ''
    if (id && props.file?.type === AiSkillFileTypeEnum.FILE) {
      // 已加载过的文件直接取暂存或缓存，避免丢失未保存内容
      if (id in originals) {
        content.value = id in props.drafts ? props.drafts[id] : originals[id]
      } else {
        loadContent(id)
      }
    }
  },
  { immediate: true }
)

/** 保存文件内容 */
const handleSave = async () => {
  if (
    !props.file ||
    props.readonly ||
    saving.value ||
    props.file.type !== AiSkillFileTypeEnum.FILE
  ) {
    return
  }
  const id = props.file.id
  const value = content.value
  saving.value = true
  try {
    await updateSkillFileContent({ id, content: value })
    originals[id] = value
    delete props.drafts[id]
    message.success(t('common.updateSuccess'))
    emit('saved', id)
  } finally {
    saving.value = false
  }
}

/** 打开 AI 草稿表单：generate - 生成；optimize - 优化 / 改写当前内容（含未保存的修改） */
const handleOpenDraft = (mode: 'generate' | 'optimize') => {
  draftFormRef.value?.open(content.value, mode)
}

/** 确认回填草稿：只回填编辑器并标记未保存，由用户再保存 */
const handleApplyDraft = (draft: string) => {
  content.value = draft
  editorMode.value = 'edit'
  if (props.file) {
    markDraft(props.file.id, draft)
  }
}

/** 保存快捷键：Ctrl/⌘ + S */
const handleKeydown = (event: KeyboardEvent) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    handleSave()
  }
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', handleKeydown))
</script>
