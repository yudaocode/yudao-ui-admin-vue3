<script lang="ts" setup>
import type { Editor as TinymceEditor, RawEditorOptions } from 'tinymce'

import Editor from '@tinymce/tinymce-vue'
import { ElMessage } from 'element-plus'

import { useUpload } from '@/components/upload/use-upload'
import { useAppStore } from '@/store/modules/app'
import { useLocaleStore } from '@/store/modules/locale'
import { isNumber } from '@/utils/is'

import ImgUpload from './img-upload.vue'
import { plugins as defaultPlugins, toolbar as defaultToolbar } from './tinymce'

defineOptions({ name: 'Tinymce' })

const props = withDefaults(
  defineProps<{
    options?: Partial<RawEditorOptions> // TinyMCE 初始化配置，覆盖默认配置；setup 会在组件内部 setup 之后执行
    toolbar?: string // 工具栏
    plugins?: string // 插件
    height?: number | string // 编辑区高度，不含菜单栏、工具栏和状态栏；数字按 px 处理，字符串支持任意 CSS 长度
    width?: number | string // 宽度
    readonly?: boolean // 是否只读：内容可选中复制，工具栏不可用
    disabled?: boolean // 是否禁用
    showImageUpload?: boolean // 是否显示右上角的上传图片按钮
    directory?: string // 上传目录前缀：图片上传到 `${directory}-image`，视频上传到 `${directory}-video`
    uploadImage?: (file: File) => Promise<string> // 自定义图片上传，返回图片地址
    uploadVideo?: (file: File) => Promise<string> // 自定义视频上传，返回视频地址
  }>(),
  {
    options: () => ({}),
    toolbar: defaultToolbar,
    plugins: defaultPlugins,
    height: 500,
    width: '100%',
    readonly: false,
    disabled: false,
    showImageUpload: true,
    directory: 'editor-default',
    uploadImage: undefined,
    uploadVideo: undefined
  }
)

const emit = defineEmits<{ change: [content: string] }>()

const modelValue = defineModel<null | string>({ default: '' }) // 富文本内容（HTML）

const content = computed({
  get: () => modelValue.value ?? '',
  set: (value: string) => (modelValue.value = value)
}) // 后端可能返回 null，统一按空内容交给编辑器

const tinymceScriptSrc = `${import.meta.env.VITE_BASE_PATH}tinymce/tinymce.min.js` // 自托管：脚本、皮肤、插件和语言包均从 public/tinymce 加载，不走 Tiny Cloud

const appStore = useAppStore()
const localeStore = useLocaleStore()

const editorRef = shallowRef<TinymceEditor>() // TinyMCE 实例，不能做深层响应式代理
const fullscreen = ref(false) // 编辑器是否全屏
const editAreaHeight = computed(() =>
  isNumber(props.height) || /^\d+(\.\d+)?$/.test(props.height) ? `${props.height}px` : props.height
) // 纯数字（含表单设计器填写的数字字符串）按 px 处理
const containerWidth = computed(() => (isNumber(props.width) ? `${props.width}px` : props.width))
const skinName = computed(() => (appStore.getIsDark ? 'oxide-dark' : 'oxide'))
const langName = computed(() => (localeStore.getCurrentLocale.lang === 'en' ? 'en' : 'zh_CN')) // 语言包需放在 public/tinymce/langs 目录
const editorKey = computed(() => `${skinName.value}-${langName.value}`) // tinymce-vue 只在创建时读取 init，切换主题、语言时重建编辑器

const { httpRequest: imageHttpRequest } = useUpload(`${props.directory}-image`)
const { httpRequest: videoHttpRequest } = useUpload(`${props.directory}-video`)

/** 上传文件：优先使用自定义上传；默认上传兼容前端直连和后端上传两种模式，返回结果的 data 均为文件地址 */
const uploadFile = async (file: File, type: 'image' | 'video') => {
  const customUpload = type === 'image' ? props.uploadImage : props.uploadVideo
  try {
    if (customUpload) {
      return await customUpload(file)
    }
    const httpRequest = type === 'image' ? imageHttpRequest : videoHttpRequest
    const { url } = await httpRequest({ file } as any)
    return url
  } catch (error: any) {
    ElMessage.error(error?.msg || (type === 'image' ? '图片上传失败' : '视频上传失败'))
    throw error
  }
}

/** 上传图片：供 TinyMCE 图片上传、粘贴图片和上传图片按钮共用 */
const handleImageUpload = (file: File) => uploadFile(file, 'image')

/** 媒体对话框的“上传”入口：TinyMCE 图片对话框已内置上传页，这里补齐视频上传 */
const handleFilePicker = (callback: (url: string) => void) => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'video/*'
  input.onchange = async () => {
    const file = input.files?.[0]
    if (!file) return
    try {
      callback(await uploadFile(file, 'video'))
    } catch {
      // 上传失败的提示已在 uploadFile 中处理
    }
  }
  input.click()
}

let chromeObserver: ResizeObserver | undefined // 监听菜单栏、工具栏和状态栏的尺寸变化

/** 按编辑区高度设置编辑器总高度：总高度 = 编辑区高度 + 菜单栏、工具栏、状态栏及边框 */
const syncHeight = (editor: TinymceEditor) => {
  const container = editor.getContainer()
  const editArea = editor.getContentAreaContainer()
  if (!container || !editArea || container.offsetHeight === 0) return // 隐藏时（如未激活的 Tab）无法测量，显示后由 ResizeObserver 再次触发
  if ((editor.plugins.fullscreen as any)?.isFullscreen()) return // 全屏时由 TinyMCE 控制尺寸
  const chromeHeight = parseFloat(getComputedStyle(container).height) - editArea.offsetHeight
  container.style.height = `calc(${editAreaHeight.value} + ${chromeHeight}px)`
}

/** 编辑器初始化完成后，开始同步高度 */
const observeChrome = (editor: TinymceEditor) => {
  chromeObserver?.disconnect()
  chromeObserver = new ResizeObserver(() => syncHeight(editor))
  const container = editor.getContainer()
  container
    .querySelectorAll('.tox-editor-header, .tox-statusbar')
    .forEach((element) => chromeObserver!.observe(element))
  syncHeight(editor)
}

const initOptions = computed((): Partial<RawEditorOptions> => ({
  menubar: 'file edit view insert format tools table help',
  language: langName.value,
  branding: false, // 不显示右下角的“使用 TinyMCE 构建”
  promotion: false, // 不显示右上角的升级按钮
  default_link_target: '_blank',
  link_title: false,
  object_resizing: true,
  skin: skinName.value,
  content_css: appStore.getIsDark ? 'dark' : 'default',
  content_style: 'body { font-family:Helvetica,Arial,sans-serif; font-size:16px }',
  contextmenu: 'link image table',
  image_advtab: true, // 图片高级选项
  image_caption: true,
  importcss_append: true,
  noneditable_class: 'mceNonEditable',
  paste_data_images: true, // 允许粘贴图片，启用 images_upload_handler 后上传到文件服务
  quickbars_selection_toolbar: 'bold italic | quicklink h2 h3 blockquote quickimage quicktable',
  toolbar_mode: 'sliding',
  convert_urls: false, // 保留上传返回的原始地址，避免同域地址被改成相对路径
  autosave_ask_before_unload: false, // 离开页面时不弹出浏览器确认，与原富文本行为一致
  file_picker_types: 'media',
  ...props.options,
  images_upload_handler: (blobInfo) => handleImageUpload(blobInfo.blob() as File),
  file_picker_callback: (callback) => handleFilePicker(callback),
  setup: (editor: TinymceEditor) => {
    editorRef.value = editor
    editor.on('init', () => observeChrome(editor))
    editor.on('change input undo redo', () => emit('change', editor.getContent()))
    editor.on('FullscreenStateChanged', (event: any) => {
      fullscreen.value = event.state
      if (!event.state) syncHeight(editor)
    })
    editor.on('remove', () => {
      chromeObserver?.disconnect()
      if (editorRef.value === editor) editorRef.value = undefined
    })
    props.options.setup?.(editor)
  }
})) // TinyMCE 初始化配置，参考 Vben 的默认配置

/** 在光标处插入上传按钮上传的图片 */
const handleImageDone = (url: string) => {
  editorRef.value?.insertContent(`<img src="${url}" />`)
}

// 高度变化时重新同步编辑器总高度
watch(editAreaHeight, () => {
  if (editorRef.value) syncHeight(editorRef.value)
})
</script>

<template>
  <!-- 显示上传图片按钮时，菜单栏右侧留出按钮位置，避免窄编辑器中按钮遮挡菜单 -->
  <div
    :class="{ '[&_.tox_.tox-menubar]:pr-100px': showImageUpload }"
    :style="{ width: containerWidth }"
    class="relative min-w-0 leading-normal"
  >
    <ImgUpload
      v-if="showImageUpload"
      v-show="editorRef"
      :disabled="readonly || disabled"
      :fullscreen="fullscreen"
      :upload-image="handleImageUpload"
      @done="handleImageDone"
    />
    <Editor
      :key="editorKey"
      v-model="content"
      :disabled="disabled"
      :init="initOptions"
      :plugins="plugins"
      :readonly="readonly"
      :tinymce-script-src="tinymceScriptSrc"
      :toolbar="toolbar"
      license-key="gpl"
    />
  </div>
</template>

<style>
/* TinyMCE 的下拉框、对话框挂在 body 下，默认 z-index 为 1300，需高于 Element Plus 弹窗（从 2000 起递增） */
.tox.tox-silver-sink.tox-tinymce-aux {
  z-index: 3000;
}
</style>
