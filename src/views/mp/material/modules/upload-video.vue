<script lang="ts" setup>
import type {
  FormInstance,
  FormRules,
  UploadInstance,
  UploadProps,
  UploadUserFile
} from 'element-plus'

import type { UploadData } from './upload'

import { uploadPermanentMaterial } from '@/api/mp/material'
import { createUploadRequest } from '@/components/upload/use-upload'

import { UploadType, beforeVideoUpload } from './upload'

const props = withDefaults(defineProps<{ modelValue?: boolean }>(), { modelValue: false })
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  uploaded: []
}>()

const message = useMessage()

const accountId = inject<number>('accountId')

const uploadRules: FormRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  introduction: [{ required: true, message: '请输入描述', trigger: 'blur' }]
}

const showDialog = computed<boolean>({
  get() {
    return props.modelValue
  },
  set(val) {
    emit('update:modelValue', val)
  }
})

const fileList = ref<UploadUserFile[]>([])

const uploadData: UploadData = reactive({
  type: UploadType.Video,
  title: '',
  introduction: '',
  accountId: accountId!
})

const uploadFormRef = ref<FormInstance>()
const uploadVideoRef = ref<UploadInstance>()

/** 校验后提交视频 */
async function submitVideo() {
  const valid = await uploadFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  uploadVideoRef.value?.submit()
}

const uploadRequest = createUploadRequest((file, onUploadProgress) =>
  uploadPermanentMaterial({ ...uploadData, file }, onUploadProgress)
) // 上传视频素材

/** 上传成功处理 */
const onUploadSuccess: UploadProps['onSuccess'] = () => {
  // 清空上传时的各种数据
  fileList.value = []
  uploadData.title = ''
  uploadData.introduction = ''

  showDialog.value = false
  message.notifySuccess('上传成功')
  emit('uploaded')
}
</script>

<template>
  <ElDialog title="新建视频" v-model="showDialog" width="600px">
    <ElUpload
      :http-request="uploadRequest"
      multiple
      :limit="1"
      :file-list="fileList"
      :before-upload="beforeVideoUpload"
      :on-success="onUploadSuccess"
      ref="uploadVideoRef"
      :auto-upload="false"
      class="mb-5"
    >
      <template #trigger>
        <ElButton type="primary" plain>选择视频</ElButton>
      </template>
      <template #tip>
        <span class="el-upload__tip" style="margin-left: 10px">
          格式支持 MP4，文件大小不超过 10MB
        </span>
      </template>
    </ElUpload>
    <ElDivider />
    <ElForm :model="uploadData" :rules="uploadRules" ref="uploadFormRef">
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="uploadData.title"
          placeholder="标题将展示在相关播放页面，建议填写清晰、准确、生动的标题"
        />
      </ElFormItem>
      <ElFormItem label="描述" prop="introduction">
        <ElInput
          :rows="3"
          type="textarea"
          v-model="uploadData.introduction"
          placeholder="介绍语将展示在相关播放页面，建议填写简洁明确、有信息量的内容"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="showDialog = false">取 消</ElButton>
      <ElButton type="primary" @click="submitVideo">提 交</ElButton>
    </template>
  </ElDialog>
</template>
