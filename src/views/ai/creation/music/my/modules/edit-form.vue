<!-- AI 音乐：修改名称与封面 -->
<script setup lang="ts">
import type { AiMusicRespVO } from '@/api/ai/creation/music'
import type { FormInstance } from 'element-plus'

import { updateMyMusic } from '@/api/ai/creation/music'

defineOptions({ name: 'AiMusicEditDialog' })

const emit = defineEmits<{ success: [] }>()
const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = reactive({ id: 0, title: '', coverUrl: '' })
const formRules = reactive({
  title: [{ required: true, message: '请输入歌曲名称', trigger: 'blur' }],
  coverUrl: [{ required: true, message: '请上传封面图片', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(music: AiMusicRespVO) {
  dialogVisible.value = true
  formData.id = music.id
  formData.title = music.title || ''
  formData.coverUrl = music.coverUrl || ''
  nextTick(() => formRef.value?.clearValidate())
}

/** 提交 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await updateMyMusic({
      id: formData.id,
      title: formData.title.trim(),
      coverUrl: formData.coverUrl
    })
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改歌曲" width="500px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="90px"
      v-loading="formLoading"
    >
      <ElFormItem label="歌曲名称" prop="title">
        <ElInput v-model="formData.title" maxlength="100" show-word-limit clearable />
      </ElFormItem>
      <ElFormItem label="封面图片" prop="coverUrl">
        <ImageUpload
          v-model="formData.coverUrl"
          :accept="['image/jpeg', 'image/png']"
          height="100px"
          width="100px"
          :show-delete="false"
        />
        <div class="ml-12px text-12px leading-20px text-[var(--el-text-color-secondary)]">
          支持 png / jpg，上传至文件服务
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
