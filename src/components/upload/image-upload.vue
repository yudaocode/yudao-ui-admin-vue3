<script lang="ts" setup>
import type { UploadFile, UploadProps, UploadUserFile } from 'element-plus'
import type { ImageUploadProps } from './types'
import type { UploadResult } from './use-upload'

import { generateUUID } from '@/utils'
import { isString } from '@/utils/is'
import { checkFileType, defaultImageAccepts, getAcceptString } from '@/utils/file'
import { createImageViewer } from '@/components/image-viewer'
import { useUpload } from './use-upload'

defineOptions({ name: 'ImageUpload' })

const props = withDefaults(defineProps<ImageUploadProps>(), {
  modelValue: undefined,
  multiple: false,
  drag: true,
  disabled: false,
  maxNumber: 5,
  maxSize: 5,
  accept: () => ['image/jpeg', 'image/png', 'image/gif'],
  height: '150px',
  width: '150px',
  borderradius: '8px',
  showDelete: true,
  showBtnText: true,
  directory: undefined
})

const emit = defineEmits<{
  'update:modelValue': [value: string | string[]]
}>()

const imageAccept = computed(() => (props.accept.length ? props.accept : defaultImageAccepts)) // 空数组按默认图片扩展名
const acceptString = computed(() => getAcceptString(imageAccept.value))

const uploadStyle = computed(() => ({
  '--upload-width': props.width,
  '--upload-height': props.height,
  '--upload-border-radius': props.borderradius
})) // 尺寸与圆角经 CSS 变量传给样式

const { t } = useI18n()
const message = useMessage()
const uuid = ref('id-' + generateUUID()) // 组件唯一 id，用于定位单图内部的上传 input

const { uploadUrl, httpRequest } = useUpload(props.directory)

/** 查看图片 */
const imagePreview = (imgUrl: string) => {
  createImageViewer({
    zIndex: 9999999,
    urlList: [imgUrl]
  })
}

/** 上传前校验格式与大小 */
const beforeUpload: UploadProps['beforeUpload'] = (rawFile) => {
  const isValidType = checkFileType(rawFile, imageAccept.value)
  const isValidSize = rawFile.size / 1024 / 1024 <= props.maxSize // 等于上限放行，超过才拒绝
  if (!isValidType) message.notifyWarning('上传图片不符合所需的格式！')
  if (!isValidSize) message.notifyWarning(`上传图片大小不能超过 ${props.maxSize}M！`)
  return isValidType && isValidSize
}

/** 上传失败提示 */
const uploadError = () => {
  message.notifyError('图片上传失败，请您重新上传！')
}

// ========== 单图 ==========

/** 单图地址 */
const singleUrl = computed(() => (isString(props.modelValue) ? props.modelValue : ''))

/** 单图：重新选择图片 */
const editImg = () => {
  const dom = document.querySelector(`#${uuid.value} .el-upload__input`)
  dom && dom.dispatchEvent(new MouseEvent('click'))
}

/** 单图：删除图片 */
const deleteImg = () => {
  emit('update:modelValue', '')
}

/** 单图：上传成功 */
const singleUploadSuccess: UploadProps['onSuccess'] = (res: any): void => {
  message.success('上传成功')
  emit('update:modelValue', (res as UploadResult).url)
}

// ========== 多图 ==========

const fileList = ref<UploadUserFile[]>([])
let emittedModelValue: string | string[] | undefined // 区分自身回写与切换表单后的外部重置

/** 多图：把地址数组或逗号分隔的字符串转为地址列表 */
const toUrls = (val?: string | string[]) => {
  if (!val) return []
  return isString(val) ? val.split(',').filter((url) => !!url) : val
}

// 监听模型绑定值变动，同步多图列表
watch(
  () => props.modelValue,
  (val) => {
    if (!props.multiple) return
    if (emittedModelValue !== undefined && toRaw(val) === emittedModelValue) {
      emittedModelValue = undefined
      return // 保留同一批次尚未完成的上传文件
    }
    emittedModelValue = undefined
    // 重新赋值：处理掉缓存，表单重置后上传组件的内容会同步清空
    fileList.value = toUrls(val).map((url) => ({
      name: url.substring(url.lastIndexOf('/') + 1),
      url
    }))
  },
  { immediate: true, deep: true }
)

/** 多图：回写图片地址，绑定值为字符串时按逗号拼接 */
const emitUpdateModelValue = () => {
  const urls = fileList.value
    .filter((file) => !file.status || file.status === 'success')
    .map((file) => file.url!)
  emittedModelValue = isString(props.modelValue) ? urls.join(',') : urls
  emit('update:modelValue', emittedModelValue)
}

/** 多图：上传成功 */
const multipleUploadSuccess: UploadProps['onSuccess'] = (res: any, uploadFile): void => {
  // 按上传文件定位；表单切换或文件删除后到达的旧回调不能写入新列表。
  const index = fileList.value.findIndex((item) => item.uid === uploadFile.uid)
  if (index < 0) {
    return
  }
  const { url } = res as UploadResult
  fileList.value[index] = {
    ...fileList.value[index],
    name: url,
    url,
    status: 'success'
  }
  message.success('上传成功')
  emitUpdateModelValue()
}

/** 多图：删除图片 */
const handleRemove = (uploadFile: UploadFile) => {
  fileList.value = fileList.value.filter(
    (item) => item.url !== uploadFile.url || item.name !== uploadFile.name
  )
  emitUpdateModelValue()
}

/** 多图：数量超限提示 */
const handleExceed = () => {
  message.notifyWarning(`当前最多只能上传 ${props.maxNumber} 张图片，请移除后上传！`)
}
</script>

<template>
  <!-- 多图 -->
  <div v-if="multiple" class="upload-box is-multiple" :style="uploadStyle">
    <el-upload
      v-model:file-list="fileList"
      :accept="acceptString"
      :action="uploadUrl"
      :before-upload="beforeUpload"
      :class="['upload', drag ? 'no-border' : '']"
      :disabled="disabled"
      :drag="drag"
      :http-request="httpRequest"
      :limit="maxNumber"
      :multiple="true"
      :on-error="uploadError"
      :on-exceed="handleExceed"
      :on-success="multipleUploadSuccess"
      list-type="picture-card"
    >
      <div class="upload-empty">
        <slot name="empty">
          <Icon icon="ep:plus" />
        </slot>
      </div>
      <template #file="{ file }">
        <img :src="file.url" class="upload-image" />
        <div class="upload-handle" @click.stop>
          <div class="handle-icon" @click="imagePreview(file.url!)">
            <Icon icon="ep:zoom-in" />
            <span>查看</span>
          </div>
          <div v-if="!disabled" class="handle-icon" @click="handleRemove(file)">
            <Icon icon="ep:delete" />
            <span>删除</span>
          </div>
        </div>
      </template>
    </el-upload>
    <div class="el-upload__tip">
      <slot name="tip"></slot>
    </div>
  </div>

  <!-- 单图 -->
  <div v-else class="upload-box is-single" :style="uploadStyle">
    <el-upload
      :id="uuid"
      :accept="acceptString"
      :action="uploadUrl"
      :before-upload="beforeUpload"
      :class="['upload', drag ? 'no-border' : '']"
      :disabled="disabled"
      :drag="drag"
      :http-request="httpRequest"
      :multiple="false"
      :on-error="uploadError"
      :on-success="singleUploadSuccess"
      :show-file-list="false"
    >
      <template v-if="singleUrl">
        <img :src="singleUrl" class="upload-image" />
        <div class="upload-handle" @click.stop>
          <div v-if="!disabled" class="handle-icon" @click="editImg">
            <Icon icon="ep:edit" />
            <span v-if="showBtnText">{{ t('action.edit') }}</span>
          </div>
          <div class="handle-icon" @click="imagePreview(singleUrl)">
            <Icon icon="ep:zoom-in" />
            <span v-if="showBtnText">{{ t('action.detail') }}</span>
          </div>
          <div v-if="showDelete && !disabled" class="handle-icon" @click="deleteImg">
            <Icon icon="ep:delete" />
            <span v-if="showBtnText">{{ t('action.del') }}</span>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="upload-empty">
          <slot name="empty">
            <Icon icon="ep:plus" />
          </slot>
        </div>
      </template>
    </el-upload>
    <div class="el-upload__tip">
      <slot name="tip"></slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.is-error {
  .upload {
    :deep(.el-upload),
    :deep(.el-upload--picture-card),
    :deep(.el-upload-dragger) {
      border: 1px dashed var(--el-color-danger) !important;

      &:hover {
        border-color: var(--el-color-primary) !important;
      }
    }
  }
}

:deep(.disabled) {
  .el-upload,
  .el-upload--picture-card,
  .el-upload-dragger {
    cursor: not-allowed !important;
    background: var(--el-disabled-bg-color) !important;
    border: 1px dashed var(--el-border-color-darker) !important;

    &:hover {
      border: 1px dashed var(--el-border-color-darker) !important;
    }
  }
}

// 单图：整个上传区域就是图片
.upload-box.is-single {
  .no-border {
    :deep(.el-upload) {
      border: none !important;
    }
  }

  :deep(.upload) {
    .el-upload {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: var(--upload-width);
      height: var(--upload-height);
      overflow: hidden;
      border: 1px dashed var(--el-border-color-darker);
      border-radius: var(--upload-border-radius);
      transition: var(--el-transition-duration-fast);

      &:hover {
        border-color: var(--el-color-primary);

        .upload-handle {
          opacity: 1;
        }
      }

      .el-upload-dragger {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: 0;
        overflow: hidden;
        background-color: transparent;
        border: 1px dashed var(--el-border-color-darker);
        border-radius: var(--upload-border-radius);

        &:hover {
          border: 1px dashed var(--el-color-primary);
        }
      }

      .el-upload-dragger.is-dragover {
        background-color: var(--el-color-primary-light-9);
        border: 2px dashed var(--el-color-primary) !important;
      }

      .upload-image {
        width: 100%;
        height: 100%;
        object-fit: contain;
      }

      .upload-empty {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        line-height: 30px;
        color: var(--el-color-info);

        .el-icon {
          font-size: 28px;
          color: var(--el-text-color-secondary);
        }
      }

      .upload-handle {
        position: absolute;
        top: 0;
        right: 0;
        display: flex;
        width: 100%;
        height: 100%;
        cursor: pointer;
        background: rgb(0 0 0 / 60%);
        opacity: 0;
        box-sizing: border-box;
        transition: var(--el-transition-duration-fast);
        align-items: center;
        justify-content: center;

        .handle-icon {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 0 6%;
          color: aliceblue;

          .el-icon {
            margin-bottom: 40%;
            font-size: 130%;
            line-height: 130%;
          }

          span {
            font-size: 85%;
            line-height: 85%;
          }
        }
      }
    }
  }

  .el-upload__tip {
    line-height: 18px;
    text-align: center;
  }
}

// 多图：按图片卡片排列
.upload-box.is-multiple {
  .no-border {
    :deep(.el-upload--picture-card) {
      border: none !important;
    }
  }

  :deep(.upload) {
    .el-upload-dragger {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 0;
      overflow: hidden;
      border: 1px dashed var(--el-border-color-darker);
      border-radius: var(--upload-border-radius);

      &:hover {
        border: 1px dashed var(--el-color-primary);
      }
    }

    .el-upload-dragger.is-dragover {
      background-color: var(--el-color-primary-light-9);
      border: 2px dashed var(--el-color-primary) !important;
    }

    .el-upload-list__item,
    .el-upload--picture-card {
      width: var(--upload-width);
      height: var(--upload-height);
      background-color: transparent;
      border-radius: var(--upload-border-radius);
    }

    .upload-image {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }

    .upload-handle {
      position: absolute;
      top: 0;
      right: 0;
      display: flex;
      width: 100%;
      height: 100%;
      cursor: pointer;
      background: rgb(0 0 0 / 60%);
      opacity: 0;
      box-sizing: border-box;
      transition: var(--el-transition-duration-fast);
      align-items: center;
      justify-content: center;

      .handle-icon {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0 6%;
        color: aliceblue;

        .el-icon {
          margin-bottom: 15%;
          font-size: 140%;
        }

        span {
          font-size: 100%;
        }
      }
    }

    .el-upload-list__item {
      &:hover {
        .upload-handle {
          opacity: 1;
        }
      }
    }

    .upload-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      font-size: 12px;
      line-height: 30px;
      color: var(--el-color-info);

      .el-icon {
        font-size: 28px;
        color: var(--el-text-color-secondary);
      }
    }
  }

  .el-upload__tip {
    line-height: 15px;
    text-align: center;
  }
}
</style>
