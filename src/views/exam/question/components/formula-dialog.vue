<!-- 插入数学公式 -->
<script lang="ts" setup>
import { FORMULA_MODE_OPTIONS, FORMULA_TEMPLATES, renderFormulaToString } from '@/views/exam/utils'

defineOptions({ name: 'ExamFormulaDialog' })

const emit = defineEmits<{ confirm: [formula: string] }>()

const dialogVisible = ref(false)
const mode = ref('inline') // 排版方式，参见 FORMULA_MODE_OPTIONS
const latex = ref('') // LaTeX 源码，不含 $ 定界符
const previewHtml = ref('')
const errorMessage = ref('')
const isValid = computed(() => !!latex.value.trim() && !!previewHtml.value && !errorMessage.value)

/** 打开弹窗 */
function open() {
  mode.value = 'inline'
  latex.value = ''
  dialogVisible.value = true
}

/** 选择模板：追加到已有内容之后 */
function handleTemplate(template: string) {
  latex.value = `${latex.value.trimEnd()} ${template}`.trimStart()
}

/** 刷新预览 */
async function refreshPreview() {
  const value = latex.value.trim()
  if (!value) {
    previewHtml.value = ''
    errorMessage.value = ''
    return
  }
  // 源码中的 $ 会与公式的定界符冲突
  if (/(?:^|[^\\])\$/.test(value)) {
    errorMessage.value = '不需要填写 $ 定界符，插入时会自动添加'
    return
  }
  try {
    previewHtml.value = await renderFormulaToString(value, true, true)
    errorMessage.value = ''
  } catch (error) {
    // 区分语法错误与公式组件加载失败
    errorMessage.value =
      error instanceof Error && error.name === 'ParseError'
        ? `公式语法有误：${error.message.replace('KaTeX parse error: ', '')}`
        : '公式组件加载失败，请检查网络后重试'
  }
}

/** 插入公式 */
function handleConfirm() {
  const value = latex.value.trim().replace(/\s*\n\s*/g, ' ')
  emit('confirm', mode.value === 'block' ? `$$${value}$$` : `$${value}$`)
  dialogVisible.value = false
}

watch(latex, refreshPreview)

/** 供父组件打开公式弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="插入数学公式" width="640">
    <ElForm label-width="80px" @submit.prevent>
      <ElFormItem label="排版方式">
        <ElRadioGroup v-model="mode">
          <ElRadio v-for="item in FORMULA_MODE_OPTIONS" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="常用模板">
        <div class="flex flex-wrap gap-8px">
          <ElButton
            v-for="item in FORMULA_TEMPLATES"
            :key="item.label"
            :title="item.latex"
            class="!ml-0"
            size="small"
            @click="handleTemplate(item.latex)"
          >
            {{ item.label }}
          </ElButton>
        </div>
      </ElFormItem>
      <ElFormItem label="LaTeX">
        <ElInput
          v-model="latex"
          :rows="3"
          class="!w-full"
          placeholder="请输入 LaTeX 源码，或点击上方模板填入"
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="预览">
        <div
          class="min-h-80px w-full flex items-center justify-center overflow-x-auto border border-[var(--el-border-color-lighter)] rounded-4px border-solid bg-[var(--el-fill-color-lighter)] px-12px"
        >
          <span
            v-if="errorMessage"
            class="text-[var(--el-color-danger)] leading-20px [overflow-wrap:anywhere]"
          >
            {{ errorMessage }}
          </span>
          <div v-else-if="isValid" v-dompurify-html="previewHtml" class="text-16px"></div>
          <span v-else class="text-[var(--el-text-color-placeholder)]">输入后自动预览</span>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="!isValid" type="primary" @click="handleConfirm">插 入</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
