<script lang="ts" setup>
import type { UploadFile, UploadProps, UploadRawFile, UploadUserFile } from 'element-plus'
import type { FileUploadProps } from './types'
import { FilePreviewDialog } from '@/components/file-preview'
import { isString } from '@/utils'
import {
  checkFileSize,
  checkFileType,
  getAcceptString,
  getFileNameFromUrl,
  getUploadLimit
} from '@/utils/file'

import { useUpload } from './use-upload'

defineOptions({ name: 'FileUpload' })

const message = useMessage()
const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
  'update:fileSize': [value: number | undefined]
  'upload-success': [file: File]
  'return-text': [value: string]
}>()

const props = withDefaults(defineProps<FileUploadProps>(), {
  modelValue: undefined,
  accept: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'],
  maxSize: 5,
  maxNumber: 1,
  autoUpload: true,
  drag: false,
  showDescription: true,
  disabled: false,
  directory: undefined,
  returnText: false,
  returnTextType: 'text'
})

// ========== 上传相关 ==========

const fileList = ref<UploadUserFile[]>([])
let emittedModelValue: string | string[] | undefined // 区分自身回写与切换表单后的外部重置

const { uploadUrl, customRequest } = useUpload(props.directory)

const acceptString = computed(() => getAcceptString(props.accept)) // 选择框的可选格式
const limit = computed(() => getUploadLimit(props.maxNumber)) // undefined 表示不限数量
const uploading = computed(() =>
  fileList.value.some((file) => file.status === 'ready' || file.status === 'uploading')
) // 是否有文件尚未上传完成，含已选择待发送的文件

/** 读取文件为 base64，去掉 data URL 前缀 */
function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = String(reader.result ?? '')
      resolve(result.slice(result.indexOf(',') + 1))
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

/** 移除校验未通过的待上传文件 */
function removeRejectedFile(file: UploadRawFile) {
  const index = fileList.value.findIndex((item) => item.uid === file.uid)
  if (index > -1) {
    fileList.value.splice(index, 1)
  }
}

/** 上传前校验数量、格式与大小 */
const beforeUpload: UploadProps['beforeUpload'] = async (file: UploadRawFile) => {
  if (!props.returnText && limit.value !== undefined && fileList.value.length >= limit.value) {
    message.error(`上传文件数量不能超过${limit.value}个!`)
    removeRejectedFile(file)
    return false
  }
  if (!checkFileType(file, props.accept)) {
    message.error(`文件格式不正确, 请上传${props.accept.join('/')}格式!`)
    removeRejectedFile(file)
    return false
  }
  if (!checkFileSize(file, props.maxSize)) {
    message.error(`上传文件大小不能超过${props.maxSize}MB!`)
    removeRejectedFile(file)
    return false
  }
  // 读取文件内容时不上传文件
  if (props.returnText) {
    const content =
      props.returnTextType === 'base64' ? await readFileAsBase64(file) : await file.text()
    emit('return-text', content)
    return false
  }
  message.success('正在上传文件，请稍候...')
  return true
}

/** 上传成功 */
const handleFileSuccess: UploadProps['onSuccess'] = (url: string, uploadFile): void => {
  // 按上传文件定位；表单切换或文件删除后到达的旧回调不能写入新列表。
  const index = fileList.value.findIndex((item) => item.uid === uploadFile.uid)
  if (index < 0) {
    return
  }
  const fileSize = uploadFile.raw?.size
  fileList.value[index] = {
    ...fileList.value[index],
    name: uploadFile.name || getFileNameFromUrl(url),
    url,
    status: 'success'
  }
  message.success('上传成功')
  emitUpdateModelValue()
  emit('update:fileSize', fileSize)
  if (uploadFile.raw) {
    emit('upload-success', uploadFile.raw) // 供需要原文件名或文件内容的业务使用
  }
}

/** 数量超限提示 */
const handleExceed: UploadProps['onExceed'] = (): void => {
  message.error(`上传文件数量不能超过${limit.value}个!`)
}

/** 删除文件 */
function handleRemove(file: UploadFile) {
  const index = fileList.value.findIndex((item) => item.uid === file.uid)
  if (index > -1) {
    fileList.value.splice(index, 1)
    emitUpdateModelValue()
    emit('update:fileSize', undefined)
  }
}

const previewRef = ref<InstanceType<typeof FilePreviewDialog>>()

/** 预览文件 */
function handlePreview(file: UploadUserFile) {
  previewRef.value?.open({ url: file.url!, fileName: file.name, downloadable: true })
}

watch(
  () => props.modelValue,
  (val: string | string[] | undefined) => {
    if (emittedModelValue !== undefined && toRaw(val) === emittedModelValue) {
      emittedModelValue = undefined
      return // 保留同一批次尚未完成的上传文件
    }
    emittedModelValue = undefined
    if (!val) {
      fileList.value = [] // fix：处理掉缓存，表单重置后上传组件的内容并没有重置
      return
    }

    fileList.value = [] // 保障数据为空
    // 情况1：字符串
    if (isString(val)) {
      fileList.value.push(...val.split(',').map((url) => ({ name: getFileNameFromUrl(url), url })))
      return
    }
    // 情况2：数组
    fileList.value.push(...(val as string[]).map((url) => ({ name: getFileNameFromUrl(url), url })))
  },
  { immediate: true, deep: true }
)

/** 回写文件地址 */
function emitUpdateModelValue() {
  // 情况1：数组结果
  let result: string | string[] = fileList.value
    .filter((file) => !file.status || file.status === 'success')
    .map((file) => file.url!)
  // 情况2：逗号分隔的字符串
  if (props.maxNumber === 1 || isString(props.modelValue)) {
    result = result.join(',')
  }
  emittedModelValue = result
  emit('update:modelValue', result)
}

/** 供父组件提交前判断是否仍有文件在上传 */
defineExpose({ uploading })
</script>

<template>
  <!-- 读取文件内容：只选文件，不上传、不展示文件列表 -->
  <ElUpload
    v-if="returnText"
    :accept="acceptString"
    :before-upload="beforeUpload"
    :disabled="disabled"
    :show-file-list="false"
    action=""
  >
    <ElButton :disabled="disabled" type="primary">
      <Icon class="mr-5px" icon="ep:upload" />
      点击上传
    </ElButton>
  </ElUpload>

  <div v-else-if="!disabled" class="upload-file">
    <ElUpload
      ref="uploadRef"
      v-model:file-list="fileList"
      :accept="acceptString"
      :action="uploadUrl"
      :auto-upload="autoUpload"
      :before-upload="beforeUpload"
      :disabled="disabled"
      :drag="drag"
      :http-request="customRequest"
      :limit="limit"
      :multiple="maxNumber !== 1"
      :on-exceed="handleExceed"
      :on-remove="handleRemove"
      :on-success="handleFileSuccess"
      :show-file-list="true"
      class="mb-5px"
      name="file"
    >
      <ElButton type="primary">
        <Icon icon="ep:upload-filled" />
        选取文件
      </ElButton>
      <template v-if="showDescription" #tip>
        <div v-if="maxSize > 0" class="text-8px">
          大小不超过 <b class="text-[#f56c6c]">{{ maxSize }}MB</b>
        </div>
        <div v-if="accept.length" class="text-8px">
          格式为 <b class="text-[#f56c6c]">{{ accept.join('/') }}</b> 的文件
        </div>
      </template>
      <template #file="row">
        <div class="flex items-center">
          <span>{{ row.file.name }}</span>
          <div class="ml-10px">
            <ElLink :href="row.file.url" underline="never" download target="_blank" type="primary">
              下载
            </ElLink>
          </div>
          <div class="ml-10px">
            <ElButton link type="danger" @click="handleRemove(row.file)"> 删除</ElButton>
          </div>
        </div>
      </template>
    </ElUpload>
  </div>

  <!-- 上传操作禁用时 -->
  <div v-else class="upload-file">
    <div
      v-for="(file, index) in fileList"
      :key="index"
      class="flex items-center border border-[var(--el-border-color-darker)] rounded-8px border-dashed"
    >
      <ElLink underline="never" @click="handlePreview(file)">{{ file.name }}</ElLink>
      <div class="ml-10px">
        <ElLink :href="file.url" underline="never" download target="_blank" type="primary">
          下载
        </ElLink>
      </div>
    </div>
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="previewRef" append-to-body />
  </div>
</template>

<style lang="scss" scoped>
:deep(.upload-file-list .el-upload-list__item) {
  position: relative;
  margin-bottom: 10px;
  line-height: 2;
  border: 1px solid #e4e7ed;
}

:deep(.el-upload-list__item-file-name) {
  max-width: 250px;
}

:deep(.upload-file-list .ele-upload-list__item-content) {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: inherit;
}

:deep(.ele-upload-list__item-content-action .el-link) {
  margin-right: 10px;
}
</style>
