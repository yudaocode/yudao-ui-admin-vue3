<!-- 绩效结果模板表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmPerformanceResultTemplateSaveReqVO } from '@/api/hrm/performance/config/result-template'
import {
  createPerformanceResultTemplate,
  getPerformanceResultTemplate,
  updatePerformanceResultTemplate
} from '@/api/hrm/performance/config/result-template'

import { PerformanceResultLevelForm } from '../components'

defineOptions({ name: 'HrmPerformanceResultTemplateForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<HrmPerformanceResultTemplateSaveReqVO>({
  id: undefined,
  name: '',
  levels: []
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '结果设置名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const resultLevelFormRef = ref<InstanceType<typeof PerformanceResultLevelForm>>()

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
      const data = await getPerformanceResultTemplate(id)
      formData.value = {
        id: data.id,
        name: data.name,
        levels: data.levels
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
  if (!resultLevelFormRef.value?.validate()) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createPerformanceResultTemplate(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updatePerformanceResultTemplate(formData.value)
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
  formData.value = {
    id: undefined,
    name: '',
    levels: [
      { name: 'S', minScore: 85, maxScore: 100, coefficient: 1.2 },
      { name: 'A', minScore: 75, maxScore: 84.99, coefficient: 1 },
      { name: 'B', minScore: 60, maxScore: 74.99, coefficient: 0.8 },
      { name: 'C', minScore: 0, maxScore: 59.99, coefficient: 0.6 }
    ]
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="920">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="结果设置名称" prop="name">
            <el-input
              v-model.trim="formData.name"
              maxlength="255"
              placeholder="请输入结果设置名称"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-form-item label="结果等级" prop="levels">
        <PerformanceResultLevelForm ref="resultLevelFormRef" v-model="formData.levels" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
