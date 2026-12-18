<!-- 项目公告新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsProjectAnnouncementSaveReqVO } from '@/api/pms/pm/project/announcement'

import {
  createProjectAnnouncement,
  getProjectAnnouncement,
  updateProjectAnnouncement
} from '@/api/pms/pm/project/announcement'

defineOptions({ name: 'PmsProjectAnnouncementForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (formData.value.id ? '编辑公告' : '发布公告'))
const formLoading = ref(false)
const formData = ref<Partial<PmsProjectAnnouncementSaveReqVO>>(getDefaultFormData())
const formRules = reactive<FormRules<PmsProjectAnnouncementSaveReqVO>>({
  content: [{ required: true, message: '公告内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(projectId: number, id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.projectId = projectId
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getProjectAnnouncement(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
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
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as PmsProjectAnnouncementSaveReqVO
    if (!formData.value.id) {
      await createProjectAnnouncement(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProjectAnnouncement(data)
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
function getDefaultFormData(): Partial<PmsProjectAnnouncementSaveReqVO> {
  return {
    id: undefined,
    projectId: undefined,
    content: '',
    fileUrls: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="680px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="公告内容" prop="content">
        <el-input
          v-model="formData.content"
          :rows="6"
          maxlength="5000"
          placeholder="请输入公告内容"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
      <el-form-item label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
