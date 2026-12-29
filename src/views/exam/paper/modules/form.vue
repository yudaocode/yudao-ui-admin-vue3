<!-- 试卷新增和编辑表单；新增后直接进入组卷 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ExamPaperSaveReqVO } from '@/api/exam/paper'

import { createPaper, getPaper, updatePaper } from '@/api/exam/paper'
import { ExamCategoryTypeEnum } from '@/utils/constants'
import { ExamCategorySelect } from '@/views/exam/category/components'

defineOptions({ name: 'ExamPaperForm' })
const emit = defineEmits<{ success: [] }>()

const router = useRouter()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}试卷`)
const formLoading = ref(false)
const defaultData: Partial<ExamPaperSaveReqVO> = {
  name: '',
  categoryId: 0,
  suggestMinutes: 60,
  remark: ''
}
const formData = ref<Partial<ExamPaperSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ExamPaperSaveReqVO>>({
  name: [
    { required: true, whitespace: true, message: '试卷名称不能为空', trigger: 'blur' },
    { max: 128, message: '试卷名称长度不能超过 128 个字符', trigger: 'blur' }
  ],
  suggestMinutes: [{ required: true, message: '建议时长不能为空', trigger: 'blur' }],
  remark: [{ max: 500, message: '试卷说明长度不能超过 500 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getPaper(id)
    if (!data) {
      message.warning('试卷不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = data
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
    const data = formData.value as ExamPaperSaveReqVO
    if (data.id) {
      await updatePaper(data)
    } else {
      const paperId = await createPaper(data)
      await router.push({ name: 'ExamPaperCompose', query: { id: paperId } })
    }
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
  <Dialog v-model="dialogVisible" :title="title" width="600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElFormItem label="试卷名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入试卷名称" />
      </ElFormItem>
      <ElFormItem label="分类" prop="categoryId">
        <ExamCategorySelect
          v-if="dialogVisible"
          v-model="formData.categoryId"
          :type="ExamCategoryTypeEnum.PAPER"
        />
      </ElFormItem>
      <ElFormItem label="建议时长" prop="suggestMinutes">
        <template #label>
          <Tooltip message="单位：分钟，新增考试选择该试卷时，默认作为作答限时" title="建议时长" />
        </template>
        <ElInputNumber
          v-model="formData.suggestMinutes"
          :min="1"
          :max="1440"
          :precision="0"
          class="!w-full"
          controls-position="right"
        />
      </ElFormItem>
      <ElFormItem label="试卷说明" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入试卷说明" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
