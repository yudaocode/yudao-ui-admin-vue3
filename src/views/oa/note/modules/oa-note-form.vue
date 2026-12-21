<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaNoteRespVO } from '@/api/oa/note'

import { DICT_TYPE, OA_NOTE_TYPE, OA_PRIORITY } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { createNote, getNote, updateNote } from '@/api/oa/note'

import OaNoteCategorySelect from './oa-note-category-select.vue'

defineOptions({ name: 'OaNoteForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaNoteRespVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '笔记类型不能为空', trigger: 'change' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }],
  title: [{ required: true, message: '笔记标题不能为空', trigger: 'blur' }],
  content: [{ required: true, validator: validateContent, trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 校验笔记正文，空段落标签不算有效内容，仅含图片、视频时视为非空 */
async function validateContent() {
  const body = new DOMParser().parseFromString(formData.value.content || '', 'text/html').body
  const text = (body.textContent || '').trim()
  if (!text && !body.querySelector('img, video')) {
    throw new Error('笔记内容不能为空')
  }
  if (text.length < 10) {
    throw new Error('笔记内容不能少于 10 个字')
  }
}

/** 打开弹窗 */
async function open(id?: number, categoryId?: number) {
  dialogVisible.value = true
  dialogTitle.value = id ? '修改笔记' : '新增笔记'
  resetForm()
  if (!id) {
    formData.value.categoryId = categoryId
  }
  formLoading.value = true
  try {
    // 修改时，加载笔记详情
    if (id) {
      formData.value.id = id
      formData.value = await getNote(id)
    }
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
  if (formLoading.value) {
    return
  }
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createNote(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateNote(formData.value)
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

/** 创建笔记默认表单数据 */
function createDefaultFormData(): OaNoteRespVO {
  return {
    type: OA_NOTE_TYPE.MINE,
    priority: OA_PRIORITY.NORMAL,
    title: '',
    content: '',
    fileUrls: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="800px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <!-- 基础信息 -->
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="笔记类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择笔记类型" class="w-full">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_NOTE_TYPE)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="优先级" prop="priority">
            <ElSelect v-model="formData.priority" placeholder="请选择优先级" class="w-full">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_PRIORITY).filter(
                  (item) => item.value <= OA_PRIORITY.IMPORTANT
                )"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="笔记目录" prop="categoryId">
            <OaNoteCategorySelect v-model="formData.categoryId" class="w-full" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 笔记内容 -->
      <ElFormItem label="笔记标题" prop="title">
        <ElInput
          v-model="formData.title"
          placeholder="请输入笔记标题"
          maxlength="255"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem label="笔记内容" prop="content">
        <Editor v-model="formData.content" height="280px" />
      </ElFormItem>
      <ElFormItem label="附件">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </ElFormItem>
    </ElForm>
    <!-- 表单操作 -->
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
