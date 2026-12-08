<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="760px">
    <el-form label-width="90px">
      <el-form-item label="方式">
        <div>
          <el-radio-group v-model="mode" :disabled="generating">
            <el-radio-button value="generate">生成</el-radio-button>
            <el-radio-button value="optimize" :disabled="!currentContent.trim()">
              优化 / 改写
            </el-radio-button>
          </el-radio-group>
          <div class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]">
            {{
              mode === 'optimize'
                ? '基于编辑器中的当前内容（含未保存的修改）优化或改写'
                : '按需求说明重新生成整篇 SKILL.md，不参考当前内容'
            }}
          </div>
        </div>
      </el-form-item>
      <el-form-item :label="mode === 'optimize' ? '优化方向' : '需求说明'">
        <el-input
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
      </el-form-item>
      <el-form-item label=" ">
        <el-button type="primary" :loading="generating" @click="handleGenerate">
          {{ drafts[mode] ? '重新生成' : '生成草稿' }}
        </el-button>
        <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
          草稿只在这里预览，确认回填后仍需手动保存
        </span>
      </el-form-item>
      <el-form-item label="草稿">
        <el-input
          v-model="drafts[mode]"
          type="textarea"
          :rows="14"
          spellcheck="false"
          placeholder="生成后在此预览，可直接修改"
          :input-style="{ fontFamily: 'monospace', fontSize: '13px', lineHeight: 1.6 }"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="!drafts[mode].trim() || generating" @click="handleApply">
        确认回填
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { generateSkillDraft, optimizeSkillDraft } from '@/api/ai1/skill'

/** AI 技能 SKILL.md 草稿表单：生成，或优化 / 改写当前内容；确认后回填编辑器，失败时保留需求与已有草稿 */
defineOptions({ name: 'AiSkillDraftForm' })

const props = defineProps<{
  skillId: number // 技能编号
}>()
const emit = defineEmits<{
  apply: [content: string] // 确认回填
}>()

/** 方式：generate - 生成；optimize - 优化 / 改写当前内容 */
type DraftMode = 'generate' | 'optimize'

const dialogVisible = ref(false) // 弹窗的是否展示
const mode = ref<DraftMode>('generate') // 方式
const requirements = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的需求说明或优化方向
const drafts = reactive<Record<DraftMode, string>>({ generate: '', optimize: '' }) // 各方式的草稿
const generating = ref(false) // 生成中
const currentContent = ref('') // 编辑器中的当前内容（含未保存的修改）
const dialogTitle = computed(() =>
  mode.value === 'optimize' ? 'AI 优化 / 改写 SKILL.md' : 'AI 生成 SKILL.md'
)

/**
 * 打开弹窗：按入口预选方式；当前内容为空时只能生成
 *
 * 需求与草稿按方式分别保留，再次打开时恢复
 */
const open = (content: string, openMode: DraftMode) => {
  currentContent.value = content
  mode.value = content.trim() ? openMode : 'generate'
  dialogVisible.value = true
}
defineExpose({ open })

/** 生成草稿：生成不传当前内容，优化 / 改写传当前内容；失败时不清空需求与已有草稿 */
const handleGenerate = async () => {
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
const handleApply = () => {
  emit('apply', drafts[mode.value])
  dialogVisible.value = false
}
</script>
