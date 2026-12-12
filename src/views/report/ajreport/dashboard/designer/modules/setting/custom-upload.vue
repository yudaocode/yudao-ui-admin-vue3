<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus'
import type { UploadResult } from '@/components/upload/use-upload'
import { useUpload } from '@/components/upload/use-upload'

defineOptions({ name: 'CustomUpload' })

const props = defineProps({
  value: {
    type: String,
    default: ''
  }
})
const emit = defineEmits(['update:value', 'change'])

const message = useMessage()
const uploadImgUrl = ref(props.value)
const fileInputRef = ref<HTMLInputElement>()

/** 回传当前地址 */
const emitValue = () => {
  emit('update:value', uploadImgUrl.value)
  emit('change', uploadImgUrl.value)
}

/** 选择文件后：只接受图片 */
const getImages = (event) => {
  const file = event.target.files[0]
  if (!file) return
  const type = file.type.split('/')[0]
  if (type === 'image') {
    upload(file)
  } else {
    message.warning('只能上传图片格式')
  }
}

/** 上传走宿主文件服务，直接使用返回的完整地址 */
const upload = async (file) => {
  let res: UploadResult
  try {
    // 只用到 file、filename 两项，el-upload 的其余回调这里没有
    res = await useUpload().httpRequest({ file, filename: file.name } as UploadRequestOptions)
  } catch (error: any) {
    message.error(error?.message || '上传失败！')
    return
  }
  uploadImgUrl.value = res.url
  emitValue()
}

/** 手动输入或清空地址 */
const changeInput = (val) => {
  if (val) {
    uploadImgUrl.value = val
  } else {
    fileInputRef.value!.value = ''
    uploadImgUrl.value = ''
  }
  emitValue()
}
</script>

<template>
  <div>
    <el-input clearable v-model.trim="uploadImgUrl" size="small" @change="changeInput">
      <template #append>
        <i class="iconfont iconfolder-o"></i>
        <input type="file" class="file" ref="fileInputRef" @change="getImages" />
      </template>
    </el-input>
  </div>
</template>
