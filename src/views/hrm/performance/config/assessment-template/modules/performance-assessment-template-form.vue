<!-- 绩效考核模板表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmPerformanceAssessmentTemplateSaveReqVO } from '@/api/hrm/performance/config/assessment-template'
import {
  createPerformanceAssessmentTemplate,
  getPerformanceAssessmentTemplate,
  updatePerformanceAssessmentTemplate
} from '@/api/hrm/performance/config/assessment-template'
import { HrmPerformanceScoreCalculation, HrmPerformanceUpperLimitType } from '@/utils/constants'

import { PerformanceAssessmentConfigEditor } from '../components'

defineOptions({ name: 'HrmPerformanceAssessmentTemplateForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<HrmPerformanceAssessmentTemplateSaveReqVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  name: [
    { required: true, message: '考核模板名称不能为空', trigger: 'blur' },
    { max: 50, message: '考核模板名称不能超过 50 个字符', trigger: 'blur' }
  ],
  illustrate: [{ max: 200, message: '考核指标说明不能超过 200 个字符', trigger: 'blur' }],
  scoreCalculation: [{ required: true, message: '总分计算不能为空', trigger: 'change' }],
  upperLimitType: [{ required: true, message: '评分上限类型不能为空', trigger: 'change' }],
  upperLimitScore: [{ required: true, message: '评分上限不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const configEditorRef = ref<InstanceType<typeof PerformanceAssessmentConfigEditor>>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      // 获取表单数据
      const data = await getPerformanceAssessmentTemplate(id)
      formData.value = {
        id: data.id,
        name: data.name,
        illustrate: data.illustrate,
        scoreCalculation: data.scoreCalculation,
        upperLimitType: data.upperLimitType,
        upperLimitScore: data.upperLimitScore,
        dimensions: data.dimensions
      }
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!configEditorRef.value?.validate()) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createPerformanceAssessmentTemplate(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updatePerformanceAssessmentTemplate(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 创建默认表单数据 */
function createDefaultFormData(): HrmPerformanceAssessmentTemplateSaveReqVO {
  return {
    id: undefined,
    name: '',
    illustrate: '',
    scoreCalculation: HrmPerformanceScoreCalculation.WEIGHTED,
    upperLimitType: HrmPerformanceUpperLimitType.UNIFIED,
    upperLimitScore: 100,
    dimensions: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1120">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="考核模板名称" prop="name">
            <el-input
              v-model="formData.name"
              maxlength="50"
              placeholder="请输入考核模板名称"
              show-word-limit
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="考核指标说明" prop="illustrate">
        <el-input
          v-model="formData.illustrate"
          :rows="3"
          maxlength="200"
          placeholder="请输入考核指标说明"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
      <PerformanceAssessmentConfigEditor ref="configEditorRef" v-model="formData" />
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
