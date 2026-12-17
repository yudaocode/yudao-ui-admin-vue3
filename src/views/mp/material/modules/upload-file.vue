<script lang="ts" setup>
import type { UploadProps, UploadUserFile } from 'element-plus'

import type { UploadData } from './upload'

import { uploadPermanentMaterial } from '@/api/mp/material'
import { createUploadRequest } from '@/components/upload/use-upload'

import { UploadType, beforeImageUpload, beforeVoiceUpload } from './upload'

const props = defineProps<{ type: UploadType }>()
const emit = defineEmits<{ uploaded: [] }>()

const message = useMessage()

const accountId = inject<number>('accountId')

const fileList = ref<UploadUserFile[]>([])

const uploadData: UploadData = reactive({
  type: UploadType.Image,
  title: '',
  introduction: '',
  accountId: accountId!
})

const onBeforeUpload = props.type === UploadType.Image ? beforeImageUpload : beforeVoiceUpload // 上传前检查

/** 上传素材 */
const uploadRequest = createUploadRequest((file, onUploadProgress) =>
  uploadPermanentMaterial({ ...uploadData, file }, onUploadProgress)
)

/** 上传成功处理 */
const onUploadSuccess: UploadProps['onSuccess'] = () => {
  // 清空上传时的各种数据
  fileList.value = []
  uploadData.title = ''
  uploadData.introduction = ''

  message.notifySuccess('上传成功')
  emit('uploaded')
}
</script>

<template>
  <el-upload
    :http-request="uploadRequest"
    multiple
    :limit="1"
    :file-list="fileList"
    :before-upload="onBeforeUpload"
    :on-success="onUploadSuccess"
    :disabled="accountId === -1"
  >
    <el-button type="primary" plain :disabled="accountId === -1"> 点击上传 </el-button>
    <template #tip>
      <span class="el-upload__tip" style="margin-left: 5px">
        <slot></slot>
      </span>
    </template>
  </el-upload>
</template>

<style lang="scss" scoped>
.el-upload__tip {
  margin-left: 5px;
}
</style>
