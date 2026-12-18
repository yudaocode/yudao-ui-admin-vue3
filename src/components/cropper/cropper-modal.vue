<script lang="ts" setup>
import type { CropendResult, Cropper, CropperChangeResult, CropperUploadParams } from './types'
import { useI18n } from 'vue-i18n'

import { useDesign } from '@/hooks/web/useDesign'
import { dataUrlToBlob } from '@/utils/download'

import CropperImage from './cropper.vue'

defineOptions({ name: 'CropperModal' })

const props = withDefaults(
  defineProps<{
    src?: string // 打开时载入的图片，一般是当前头像 URL
    circled?: boolean // 导出圆形图片
    size?: number // 所选图片大小上限，单位 MB，0 表示不限制
    uploadApi: (params: CropperUploadParams) => Promise<string> // 上传裁剪结果并返回图片 URL
  }>(),
  { src: '', circled: true, size: 0 }
)
const emit = defineEmits<{ uploadSuccess: [result: CropperChangeResult] }>()
const { t } = useI18n()
const message = useMessage()
const { getPrefixCls } = useDesign()
const prefixCls = getPrefixCls('cropper-am')

const dialogVisible = ref(false)
const uploading = ref(false)
const imageSrc = ref('') // 裁剪区当前载入的图片
const cropperKey = ref(0) // 每次打开时递增，重建裁剪区
const previewSource = ref('') // 裁剪结果的 PNG dataURL，为空表示还没有可上传的图片
const cropper = shallowRef<Cropper>()
let filename = '' // 所选文件的原名，没有重新选图时为空

/** 选择图片：只在本地读取，不上传 */
function handleBeforeUpload(file: File) {
  if (props.size > 0 && file.size > 1024 * 1024 * props.size) {
    message.warning(t('cropper.imageTooBig'))
    return false
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    loadImage((e.target?.result as string) ?? '')
    filename = file.name
  }
  reader.readAsDataURL(file)
  return false
}

/** 载入图片并重建裁剪区 */
function loadImage(source: string) {
  imageSrc.value = source
  previewSource.value = ''
  cropper.value = undefined
  cropperKey.value++
}

/** 裁剪结束时更新预览图 */
function handleCropend({ imgBase64 }: CropendResult) {
  previewSource.value = imgBase64
}

/** 保存裁剪器实例 */
function handleReady(cropperInstance: Cropper) {
  cropper.value = cropperInstance
}

/** 图片加载失败（如跨域图片没有 CORS 响应头）时清空预览，确认时按未选择图片处理 */
function handleCropendError() {
  previewSource.value = ''
}

/** 执行工具栏操作 */
function handlerToolbar(event: string, arg?: number) {
  if (!cropper.value) {
    return
  }
  const cropperImage = cropper.value.getCropperImage()
  const cropperSelection = cropper.value.getCropperSelection()

  if (event === 'reset') {
    cropperImage?.$resetTransform()
    // 重置变换后图片贴在左上角，重新居中
    cropperImage?.$center('contain')
    cropperSelection?.$reset()
  } else if (event === 'rotate') {
    cropperImage?.$rotate(`${arg}deg`)
  } else if (event === 'scaleX') {
    // 2.x 的 $scale 与当前矩阵相乘，每次传 -1 就是翻转一次
    cropperImage?.$scale(-1, 1)
  } else if (event === 'scaleY') {
    cropperImage?.$scale(1, -1)
  } else if (event === 'zoom') {
    cropperImage?.$zoom(arg!)
  }
}

/** 确认：上传裁剪结果，成功后发出 uploadSuccess 并关闭；失败时保持打开，错误由请求层提示 */
async function handleOk() {
  if (!previewSource.value) {
    message.warning('未选择图片')
    return
  }
  // 裁剪结果固定为 PNG，文件名后缀必须与内容一致
  const dotIndex = filename.lastIndexOf('.')
  const baseName = dotIndex > 0 ? filename.slice(0, dotIndex) : filename
  const uploadFilename = `${baseName || 'image'}.png`
  const source = previewSource.value
  uploading.value = true
  try {
    const url = await props.uploadApi({
      file: dataUrlToBlob(source),
      filename: uploadFilename,
      name: 'file'
    })
    emit('uploadSuccess', { source, data: url, filename: uploadFilename })
    dialogVisible.value = false
  } finally {
    uploading.value = false
  }
}

/** 打开：载入当前图片，清掉上一次的选择和预览 */
function open() {
  filename = ''
  loadImage(props.src)
  dialogVisible.value = true
}

/** 关闭弹窗 */
function close() {
  dialogVisible.value = false
}

defineExpose({ open, close })
</script>

<template>
  <div @click.stop>
    <Dialog
      v-model="dialogVisible"
      :canFullscreen="false"
      :title="t('cropper.modalTitle')"
      maxHeight="380px"
      width="800px"
    >
      <div :class="prefixCls">
        <div :class="`${prefixCls}-left`">
          <div :class="`${prefixCls}-cropper`">
            <CropperImage
              v-if="imageSrc"
              :key="cropperKey"
              :circled="circled"
              :crossorigin="imageSrc.startsWith('data:') ? undefined : 'anonymous'"
              :src="imageSrc"
              height="300px"
              @cropend="handleCropend"
              @cropend-error="handleCropendError"
              @ready="handleReady"
            />
          </div>

          <div :class="`${prefixCls}-toolbar`">
            <el-upload :beforeUpload="handleBeforeUpload" :fileList="[]" accept="image/*">
              <el-tooltip :content="t('cropper.selectImage')" placement="bottom">
                <el-button type="primary">
                  <Icon icon="ant-design:upload-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
            </el-upload>
            <el-space>
              <el-tooltip :content="t('cropper.btn_reset')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('reset')"
                >
                  <Icon icon="ant-design:reload-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_rotate_left')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('rotate', -45)"
                >
                  <Icon icon="ant-design:rotate-left-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_rotate_right')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('rotate', 45)"
                >
                  <Icon icon="ant-design:rotate-right-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_scale_x')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('scaleX')"
                >
                  <Icon icon="vaadin:arrows-long-h" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_scale_y')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('scaleY')"
                >
                  <Icon icon="vaadin:arrows-long-v" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_zoom_in')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('zoom', 0.1)"
                >
                  <Icon icon="ant-design:zoom-in-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
              <el-tooltip :content="t('cropper.btn_zoom_out')" placement="bottom">
                <el-button
                  :disabled="!imageSrc"
                  size="small"
                  type="primary"
                  @click="handlerToolbar('zoom', -0.1)"
                >
                  <Icon icon="ant-design:zoom-out-outlined" class="mr-1px" />
                </el-button>
              </el-tooltip>
            </el-space>
          </div>
        </div>
        <div :class="`${prefixCls}-right`">
          <div :class="`${prefixCls}-preview`">
            <img v-if="previewSource" :alt="t('cropper.preview')" :src="previewSource" />
          </div>
          <template v-if="previewSource">
            <div :class="`${prefixCls}-group`">
              <el-avatar :src="previewSource" size="large" />
              <el-avatar :size="48" :src="previewSource" />
              <el-avatar :size="64" :src="previewSource" />
              <el-avatar :size="80" :src="previewSource" />
            </div>
          </template>
        </div>
      </div>
      <template #footer>
        <el-button @click="close">{{ t('common.cancel') }}</el-button>
        <el-button :loading="uploading" type="primary" @click="handleOk">
          {{ t('cropper.okText') }}
        </el-button>
      </template>
    </Dialog>
  </div>
</template>

<style lang="scss">
$prefix-cls: #{$namespace}-cropper-am;

.#{$prefix-cls} {
  display: flex;

  &-left,
  &-right {
    height: 340px;
  }

  &-left {
    width: 55%;
  }

  &-right {
    width: 45%;
  }

  &-cropper {
    height: 300px;
    background: #eee;
    background-image:
      linear-gradient(
        45deg,
        rgb(0 0 0 / 25%) 25%,
        transparent 0,
        transparent 75%,
        rgb(0 0 0 / 25%) 0
      ),
      linear-gradient(
        45deg,
        rgb(0 0 0 / 25%) 25%,
        transparent 0,
        transparent 75%,
        rgb(0 0 0 / 25%) 0
      );
    background-position:
      0 0,
      12px 12px;
    background-size: 24px 24px;
  }

  &-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
  }

  &-preview {
    width: 220px;
    height: 220px;
    margin: 0 auto;
    overflow: hidden;
    border: 1px solid;
    border-radius: 50%;

    img {
      width: 100%;
      height: 100%;
    }
  }

  &-group {
    display: flex;
    padding-top: 8px;
    margin-top: 8px;
    border-top: 1px solid;
    justify-content: space-around;
    align-items: center;
  }
}
</style>
