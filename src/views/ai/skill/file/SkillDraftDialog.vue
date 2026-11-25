<template>
  <Dialog title="AI 生成 / 优化 SKILL.md" v-model="dialogVisible" width="760px">
    <el-form label-width="90px">
      <el-form-item label="方式">
        <el-radio-group v-model="mode">
          <el-radio-button value="generate">生成</el-radio-button>
          <el-radio-button value="optimize" :disabled="!currentContent.trim()">
            优化当前内容
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item :label="mode === 'optimize' ? '优化方向' : '需求说明'">
        <el-input
          v-model="requirement"
          type="textarea"
          :rows="3"
          maxlength="2000"
          show-word-limit
          :placeholder="
            mode === 'optimize'
              ? '例如：补充输出格式，精简步骤'
              : '例如：分析订单统计口径，输出日报表格式'
          "
        />
      </el-form-item>
      <el-form-item label=" ">
        <el-button type="primary" :loading="generating" @click="handleGenerate">
          {{ draft ? '重新生成' : '生成草稿' }}
        </el-button>
        <span class="ml-12px text-12px text-[var(--el-text-color-secondary)]">
          草稿只在这里预览，确认回填后仍需手动保存
        </span>
      </el-form-item>
      <el-form-item label="草稿">
        <el-input
          v-model="draft"
          type="textarea"
          :rows="14"
          spellcheck="false"
          placeholder="生成后在此预览，可直接修改"
          :input-style="{ fontFamily: 'monospace', fontSize: '13px', lineHeight: 1.6 }"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" :disabled="!draft.trim() || generating" @click="handleApply">
        确认回填
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { SkillApi } from '@/api/ai/skill'

/** AI 技能 SKILL.md 草稿弹窗：生成或优化，确认后回填编辑器；失败时保留需求与已有草稿 */
defineOptions({ name: 'AiSkillDraftDialog' })

const props = defineProps<{
  skillId: number // 技能编号
}>()
const emit = defineEmits<{
  apply: [content: string] // 确认回填
}>()

const dialogVisible = ref(false)
const mode = ref<'generate' | 'optimize'>('generate')
const requirement = ref('')
const draft = ref('')
const generating = ref(false)
const currentContent = ref('') // 编辑器中的当前内容

/** 打开弹窗：带当前内容时默认进入优化；再次打开保留上次的需求与草稿 */
const open = (content: string) => {
  currentContent.value = content
  if (!content.trim()) {
    mode.value = 'generate'
  } else if (!draft.value) {
    mode.value = 'optimize'
  }
  dialogVisible.value = true
}
defineExpose({ open })

/** 生成草稿：失败时不清空需求与已有草稿 */
const handleGenerate = async () => {
  generating.value = true
  try {
    draft.value = await SkillApi.generateSkillDraft({
      skillId: props.skillId,
      requirement: requirement.value.trim() || undefined,
      content: mode.value === 'optimize' ? currentContent.value : undefined
    })
  } finally {
    generating.value = false
  }
}

/** 确认回填 */
const handleApply = () => {
  emit('apply', draft.value)
  dialogVisible.value = false
}
// TODO @AI：这个界面貌似出不来呀？！
</script>
