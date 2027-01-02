<!-- 添加交叉配额：限制两道选择题的选项组合 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import { createSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { toPlainText } from '@/utils'
import { SurveyQuotaFullStrategyEnum } from '@/utils/constants'
import {
  buildCrossKey,
  isDynamicOption,
  SURVEY_CROSS_QUOTA_TYPES
} from '@/views/survey/components/schema'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyQuotaCrossForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { questions, readonly, setting } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: {
  questionKeyA?: string
  optionKeyA?: string
  questionKeyB?: string
  optionKeyB?: string
  limitCount?: number
  fullStrategy: number
} = {
  questionKeyA: undefined,
  optionKeyA: undefined,
  questionKeyB: undefined,
  optionKeyB: undefined,
  limitCount: undefined,
  fullStrategy: SurveyQuotaFullStrategyEnum.DISABLE_OPTION
}
const formData = ref({ ...defaultData })
const formRules: FormRules = {
  questionKeyA: [{ required: true, message: '题目 A 不能为空', trigger: 'change' }],
  optionKeyA: [{ required: true, message: '选项 A 不能为空', trigger: 'change' }],
  questionKeyB: [{ required: true, message: '题目 B 不能为空', trigger: 'change' }],
  optionKeyB: [{ required: true, message: '选项 B 不能为空', trigger: 'change' }],
  limitCount: [{ required: true, message: '名额上限不能为空', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()
const crossQuestions = computed(() =>
  questions.value.filter(
    ({ question }) => SURVEY_CROSS_QUOTA_TYPES.includes(question.type) && !isDynamicOption(question)
  )
)
const optionsA = computed(() => getOptions(formData.value.questionKeyA))
const optionsB = computed(() => getOptions(formData.value.questionKeyB))

/** 获取题目的选项 */
function getOptions(questionKey?: string) {
  return crossQuestions.value.find((item) => item.key === questionKey)?.question.options ?? []
}

/** 打开表单 */
function open() {
  resetForm()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 填写期间权限可能变化
  if (readonly.value) {
    message.warning('没有编辑权限，不能新增名额')
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const { questionKeyA, optionKeyA, questionKeyB, optionKeyB, limitCount, fullStrategy } =
    formData.value
  formLoading.value = true
  try {
    // 提交请求
    await createSurveyOptionQuotaList({
      surveyId: setting.value.surveyId,
      items: [
        {
          questionKey: buildCrossKey(questionKeyA!, questionKeyB!),
          itemKey: buildCrossKey(optionKeyA!, optionKeyB!),
          limitCount: limitCount!,
          fullStrategy
        }
      ]
    })
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加交叉配额" width="600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="题目 A" prop="questionKeyA">
        <ElSelect
          v-model="formData.questionKeyA"
          filterable
          placeholder="请选择单选、多选或下拉题"
          no-data-text="问卷中没有支持交叉配额的单选、多选或下拉题，使用系统字典或外部接口选项的题目不支持"
          class="!w-full"
          @change="formData.optionKeyA = undefined"
        >
          <ElOption
            v-for="item in crossQuestions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
            :disabled="item.key === formData.questionKeyB"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="选项 A" prop="optionKeyA">
        <ElSelect
          v-model="formData.optionKeyA"
          filterable
          placeholder="请选择选项"
          no-data-text="请先选择题目 A"
          class="!w-full"
        >
          <ElOption
            v-for="item in optionsA"
            :key="item.key"
            :label="toPlainText(item.label)"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="题目 B" prop="questionKeyB">
        <ElSelect
          v-model="formData.questionKeyB"
          filterable
          placeholder="请选择另一道单选、多选或下拉题"
          no-data-text="问卷中没有其它支持交叉配额的题目"
          class="!w-full"
          @change="formData.optionKeyB = undefined"
        >
          <ElOption
            v-for="item in crossQuestions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
            :disabled="item.key === formData.questionKeyA"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="选项 B" prop="optionKeyB">
        <ElSelect
          v-model="formData.optionKeyB"
          filterable
          placeholder="请选择选项"
          no-data-text="请先选择题目 B"
          class="!w-full"
        >
          <ElOption
            v-for="item in optionsB"
            :key="item.key"
            :label="toPlainText(item.label)"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="名额上限" prop="limitCount">
        <ElInputNumber
          v-model="formData.limitCount"
          :min="0"
          :max="999999"
          :precision="0"
          controls-position="right"
          class="!w-150px"
        />
        <span class="ml-10px text-12px text-[var(--el-text-color-secondary)]">
          0 表示关闭该组合；新增时会先计入已有的有效答卷
        </span>
      </ElFormItem>
      <ElFormItem label="满额后" prop="fullStrategy">
        <ElRadioGroup v-model="formData.fullStrategy">
          <ElRadio :value="SurveyQuotaFullStrategyEnum.DISABLE_OPTION">该组合不可再选</ElRadio>
          <ElRadio :value="SurveyQuotaFullStrategyEnum.STOP_COLLECT">整份问卷停止收集</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
