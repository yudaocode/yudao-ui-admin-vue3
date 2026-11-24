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
<script lang="ts" setup>
// TODO @AI：unocss？CANCEL：样式是 Element Plus 输入框前后缀的覆盖和覆盖在后缀上的透明文件框 .file，与 ImageSelect 相同，
//  属于设计器全局共享规则，已合并到 designer/styles/designer.scss；前后缀是组件内部节点，改模板类名够不到
import type { UploadRequestOptions } from 'element-plus'
import { useUpload } from '@/components/UploadFile/src/useUpload'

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
  let res
  try {
    // 只用到 file、filename 两项，el-upload 的其余回调这里没有
    res = await useUpload().httpRequest({ file, filename: file.name } as UploadRequestOptions)
  } catch (error: any) {
    message.error(error?.message || '上传失败！')
    return
  }
  uploadImgUrl.value = res.data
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
