<!-- 课程章节新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseChapterSaveReqVO } from '@/api/lms/course/chapter'

import { createChapter, getChapter, updateChapter } from '@/api/lms/course/chapter'

defineOptions({ name: 'LmsCourseChapterForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}章节`)
const formLoading = ref(false)
const defaultData: Partial<LmsCourseChapterSaveReqVO> = {
  name: '',
  description: ''
}
const formData = ref<Partial<LmsCourseChapterSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  name: [{ required: true, whitespace: true, message: '章节名称不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(courseId: number, id?: number) {
  resetForm()
  formData.value.courseId = courseId
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const chapter = await getChapter(id)
    if (!chapter) {
      message.error('章节不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = chapter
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formData.value.id) {
      await updateChapter(formData.value as LmsCourseChapterSaveReqVO)
    } else {
      await createChapter(formData.value as LmsCourseChapterSaveReqVO)
    }
    message.success('操作成功')
    dialogVisible.value = false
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
  <Dialog v-model="dialogVisible" :title="title" width="520">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="章节名称" prop="name">
        <ElInput v-model="formData.name" maxlength="128" placeholder="请输入章节名称" />
      </ElFormItem>
      <ElFormItem label="章节说明" prop="description">
        <ElInput
          v-model="formData.description"
          :rows="3"
          maxlength="512"
          placeholder="请输入章节说明"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
