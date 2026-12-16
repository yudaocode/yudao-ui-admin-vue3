<!-- 图片选择 -->
<script lang="ts" setup>
import { updateFile } from '@/api/infra/file'
import Picture from '@/views/mall/promotion/kefu/modules/asserts/picture.svg'

defineOptions({ name: 'PictureSelectUpload' })

const message = useMessage()

interface SelectedFile {
  file: File
  uid: number
}

const emits = defineEmits<{
  (e: 'send-picture', v: string): void
}>()
/** 选择并上传文件 */
async function selectAndUpload() {
  const files = await getFiles()
  if (!files.length) return
  message.success('图片发送中请稍等。。。')
  const res = await updateFile({ file: files[0].file })
  emits('send-picture', res.data)
}

/**
 * 唤起文件选择窗口，并获取选择的文件
 *
 * @param {Object} options - 配置选项
 * @param {boolean} [options.multiple=true] - 是否支持多选
 * @param {string} [options.accept=''] - 文件上传格式限制
 * @param {number} [options.limit=1] - 单次上传最大文件数
 * @param {number} [options.fileSize=500] - 单个文件大小限制（单位：MB）
 * @returns {Promise<Array>} 选择的文件列表，每个文件带有一个uid；取消选择时为空列表
 */
async function getFiles(options = {}): Promise<SelectedFile[]> {
  const { multiple, accept, limit, fileSize } = {
    multiple: true,
    accept: 'image/jpeg, image/png, image/gif', // 默认选择图片
    limit: 1,
    fileSize: 500,
    ...options
  }

  // 创建文件选择元素
  const input = document.createElement('input')
  input.type = 'file'
  input.style.display = 'none'
  if (multiple) input.multiple = true
  if (accept) input.accept = accept

  document.body.appendChild(input)

  try {
    return await new Promise<SelectedFile[]>((resolve, reject) => {
      // 取消选择不触发 change：移除元素并返回空列表
      input.addEventListener(
        'cancel',
        () => {
          input.remove()
          resolve([])
        },
        { once: true }
      )
      input.addEventListener(
        'change',
        () => {
          const filesArray = Array.from(input.files ?? [])
          input.remove()

          if (filesArray.length > limit) {
            reject({ errorType: 'limit', files: filesArray })
            return
          }
          const overSizedFiles = filesArray.filter((file) => file.size / 1024 ** 2 > fileSize)
          if (overSizedFiles.length > 0) {
            reject({ errorType: 'fileSize', files: overSizedFiles })
            return
          }

          resolve(filesArray.map((file, index) => ({ file, uid: Date.now() + index })))
        },
        { once: true }
      )
      input.click()
    })
  } catch (error) {
    console.error('选择文件出错:', error)
    throw error
  }
}
</script>

<template>
  <div>
    <img :src="Picture" class="w-35px h-35px" @click="selectAndUpload" />
  </div>
</template>

<style lang="scss" scoped></style>
