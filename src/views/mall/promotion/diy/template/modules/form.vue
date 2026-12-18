<!-- 装修模板新增和编辑表单 -->
<script lang="ts" setup>
import type { DiyTemplateSaveReqVO } from '@/api/mall/promotion/diy/template'
import type { FormInstance } from 'element-plus'

import {
  createDiyTemplate,
  getDiyTemplate,
  updateDiyTemplate
} from '@/api/mall/promotion/diy/template'

defineOptions({ name: 'DiyTemplateForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}装修模板`)
const formLoading = ref(false)
const formData = ref<Partial<DiyTemplateSaveReqVO> & { previewPicUrls: string[] }>({
  id: undefined,
  name: undefined,
  remark: undefined,
  previewPicUrls: []
})
const formRules = reactive({
  name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = { previewPicUrls: [], ...(await getDiyTemplate(id)) }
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as DiyTemplateSaveReqVO
    if (!formData.value.id) {
      await createDiyTemplate(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateDiyTemplate(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    remark: undefined,
    previewPicUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="模板名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入模板名称" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" />
      </el-form-item>
      <el-form-item label="预览图" prop="previewPicUrls">
        <ImageUpload multiple v-model="formData.previewPicUrls" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
