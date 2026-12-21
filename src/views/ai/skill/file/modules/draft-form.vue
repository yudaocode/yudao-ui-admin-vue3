<!-- AI 技能 SKILL.md 草稿表单：生成，或优化 / 改写当前内容；确认后回填编辑器，失败时保留需求与已有草稿 -->
<script setup lang="ts">
import { generateSkillDraft, optimizeSkillDraft } from '@/api/ai/skill'

defineOptions({ name: 'AiSkillDraftForm' })

const props = defineProps<{
  skillId: number // 技能编号
}>()
const emit = defineEmits<{
  apply: [content: string] // 确认回填
}>()

/** 方式：generate - 生成；optimize - 优化 / 改写当前内容 */
type DraftMode = 'generate' | 'optimize'

const dialogVisible = ref(false)
const mode = ref<DraftMode>('generate')
const requirements = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的需求说明或优化方向
const drafts = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的草稿
const generating = ref(false)
const currentContent = ref('') // 编辑器中的当前内容（含未保存的修改）
const title = computed(() =>
  mode.value === 'optimize' ? 'AI 优化 / 改写 SKILL.md' : 'AI 生成 SKILL.md'
)

/**
 * 打开弹窗：按入口预选方式；当前内容为空时只能生成
 *
 * 需求与草稿按方式分别保留，再次打开时恢复
 */
function open(content: string, openMode: DraftMode) {
  currentContent.value = content
  mode.value = content.trim() ? openMode : 'generate'
  dialogVisible.value = true
}

/** 生成草稿：生成不传当前内容，优化 / 改写传当前内容；失败时不清空需求与已有草稿 */
async function handleGenerate() {
  const targetMode = mode.value
  const requirement = requirements[targetMode].trim() || undefined
  generating.value = true
  try {
    drafts[targetMode] =
      targetMode === 'optimize'
        ? await optimizeSkillDraft({
            skillId: props.skillId,
            requirement,
            content: currentContent.value
          })
        : await generateSkillDraft({ skillId: props.skillId, requirement })
  } finally {
    generating.value = false
  }
}

/** 确认回填 */
function handleApply() {
  emit('apply', drafts[mode.value])
  dialogVisible.value = false
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="760px">
    <ElForm label-width="90px">
      <ElFormItem label="方式">
        <div>
          <ElRadioGroup v-model="mode" :disabled="generating">
            <ElRadioButton value="generate">生成</ElRadioButton>
            <ElRadioButton value="optimize" :disabled="!currentContent.trim()">
              优化 / 改写
            </ElRadioButton>
          </ElRadioGroup>
          <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
            {{
              mode === 'optimize'
                ? '基于编辑器中的当前内容（含未保存的修改）优化或改写'
                : '按需求说明重新生成整篇 SKILL.md，不参考当前内容'
            }}
          </div>
        </div>
      </ElFormItem>
      <ElFormItem :label="mode === 'optimize' ? '优化方向' : '需求说明'">
        <ElInput
          v-model="requirements[mode]"
          type="textarea"
          :rows="3"
          maxlength="2000"
          show-word-limit
          :placeholder="
            mode === 'optimize'
              ? '例如：补充输出格式，精简步骤；改写为更易执行的清单'
              : '例如：分析订单统计口径，输出日报表格式'
          "
        />
      </ElFormItem>
      <ElFormItem label=" ">
        <ElButton type="primary" :loading="generating" @click="handleGenerate">
          {{ drafts[mode] ? '重新生成' : '生成草稿' }}
        </ElButton>
        <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
          草稿只在这里预览，确认回填后仍需手动保存
        </span>
      </ElFormItem>
      <ElFormItem label="草稿">
        <ElInput
          v-model="drafts[mode]"
          type="textarea"
          :rows="14"
          spellcheck="false"
          placeholder="生成后在此预览，可直接修改"
          :input-style="{ fontFamily: 'monospace', fontSize: '13px', lineHeight: 1.6 }"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="!drafts[mode].trim() || generating" @click="handleApply">
        确认回填
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
