<!-- 知识库分组新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsKnowledgeGroupSaveReqVO } from '@/api/pms/kb/library/group'

import {
  createKnowledgeGroup,
  getKnowledgeGroup,
  updateKnowledgeGroup
} from '@/api/pms/kb/library/group'
import { PmsKnowledgeGroupType } from '@/utils/constants'

/** 分组表单数据：提交时沿用原有载荷，额外携带 sort、type（后端忽略） */
type KnowledgeGroupFormData = PmsKnowledgeGroupSaveReqVO & { sort?: number; type?: number }

defineOptions({ name: 'PmsKnowledgeGroupForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}知识库分组`)
const formLoading = ref(false)
const formData = ref<KnowledgeGroupFormData>(getDefaultFormData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '请输入分组名称', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getKnowledgeGroup(id)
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
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createKnowledgeGroup(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateKnowledgeGroup(formData.value)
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData(): KnowledgeGroupFormData {
  return {
    id: undefined,
    name: '',
    sort: 0,
    type: PmsKnowledgeGroupType.CUSTOM
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="520px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <el-form-item label="分组名称" prop="name">
        <el-input v-model.trim="formData.name" maxlength="100" placeholder="请输入分组名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
