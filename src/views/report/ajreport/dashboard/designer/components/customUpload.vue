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
// TODO @AI：代码风格，要改成 vue3 么？DONE：V0 改成 <script setup>，属性、事件、上传方式和模板不变
// TODO @AI：unocss？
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
<style lang="scss">
.aj-dashboard-designer {
  .file {
    position: absolute;
    top: 0;
    right: 0;
    width: 100%;
    padding: 100%;
    opacity: 0;
  }

  .el-input-group__append,
  .el-input-group__prepend {
    padding: 0 10px !important;
    overflow: hidden;
  }

  .el-input-group__append .iconfont {
    font-size: 12px;
  }
}
</style>
