<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus'

defineOptions({ name: 'TinymceImageUpload' })

const props = defineProps<{
  uploadImage: (file: File) => Promise<string> // 上传图片，返回图片地址
  disabled?: boolean // 是否禁用
  fullscreen?: boolean // 编辑器是否全屏：全屏时按钮固定定位，避免被全屏编辑器遮挡
}>()

const emit = defineEmits<{ done: [url: string] }>()

const uploading = ref(false) // 是否上传中

/** 逐个上传图片，成功后交给编辑器插入 */
const customRequest = async (options: UploadRequestOptions) => {
  uploading.value = true
  try {
    const url = await props.uploadImage(options.file)
    emit('done', url)
    options.onSuccess(url)
  } catch (error: any) {
    options.onError(error)
  } finally {
    uploading.value = false
  }
}
</script>

<template>
  <div :class="fullscreen ? 'fixed z-10000' : 'absolute z-20'" class="right-10px top-4px">
    <el-upload
      :disabled="disabled"
      :http-request="customRequest"
      :show-file-list="false"
      accept=".jpg,.jpeg,.gif,.png,.webp"
      multiple
    >
      <el-button :disabled="disabled" :loading="uploading" type="primary">上传图片</el-button>
    </el-upload>
  </div>
</template>
