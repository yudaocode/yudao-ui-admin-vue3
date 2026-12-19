<!-- 图片选择 -->
<script lang="ts" setup>
import { updateFile } from '@/api/infra/file'
import Picture from '@/views/mall/promotion/kefu/modules/asserts/picture.svg'

defineOptions({ name: 'PictureSelectUpload' })

const message = useMessage()

const emits = defineEmits<{
  (e: 'send-picture', v: string): void
}>()

const LIMIT = 1 // 单次上传最大文件数
const FILE_SIZE = 500 // 单个文件大小限制，单位 MB

const inputRef = ref<HTMLInputElement>()

/** 唤起图片选择窗口 */
function selectPicture() {
  inputRef.value?.click()
}

/** 校验并上传选中的图片；取消选择不派发 change，没有待结束的等待 */
async function handleChange(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  input.value = '' // 清空后可再次选择同一张图片
  if (!files.length) {
    return
  }
  if (files.length > LIMIT) {
    throw new Error(`超出上传数量限制，最多允许 ${LIMIT} 个文件`)
  }
  if (files.some((file) => file.size / 1024 ** 2 > FILE_SIZE)) {
    throw new Error(`文件大小超出限制，单个文件最大允许 ${FILE_SIZE}MB`)
  }
  message.success('图片发送中请稍等。。。')
  const res = await updateFile({ file: files[0] })
  emits('send-picture', res.data)
}
</script>

<template>
  <div>
    <img :src="Picture" class="w-35px h-35px" @click="selectPicture" />
    <input
      ref="inputRef"
      type="file"
      accept="image/jpeg, image/png, image/gif"
      multiple
      hidden
      @change="handleChange"
    />
  </div>
</template>

<style lang="scss" scoped></style>
