import type { App } from 'vue'
import { defineComponent, getCurrentInstance, h } from 'vue'
// 👇使用 form-create 需额外全局引入 element plus 组件
import {
  // ElAutocomplete,
  // ElButton,
  // ElCascader,
  // ElCheckbox,
  // ElCheckboxButton,
  // ElCheckboxGroup,
  // ElCol,
  // ElColorPicker,
  // ElDatePicker,
  // ElDialog,
  // ElForm,
  // ElInput,
  // ElInputNumber,
  // ElPopover,
  // ElRadio,
  // ElRadioButton,
  // ElRadioGroup,
  // ElRate,
  // ElRow,
  // ElSelect,
  // ElSlider,
  // ElSwitch,
  // ElTimePicker,
  // ElTooltip,
  // ElTree,
  // ElUpload,
  // ElIcon,
  // ElProgress,
  // 以上会由 @form-create/element-ui/auto-import 自动引入
  ElAlert,
  ElTransfer,
  ElAside,
  ElContainer,
  ElDivider,
  ElHeader,
  ElMain,
  ElPopconfirm,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
  ElDropdown,
  ElDropdownMenu,
  ElDropdownItem,
  ElBadge,
  ElTag,
  ElText,
  ElMenu,
  ElMenuItem,
  ElFooter,
  ElMessage,
  ElCollapse,
  ElCollapseItem,
  ElCard,
  ElTreeSelect
  // ElFormItem,
  // ElOption
} from 'element-plus'
import formCreate from '@form-create/element-ui'
import install from '@form-create/element-ui/auto-import'
// 设计器提供的签名、表格表单等组件（FcEditor、FcTitle、SignaturePad、TableForm、FcTable），渲染设计器生成的表单需要，无需加载整个设计器
import '@form-create/designer/dist/components.es.js'

//======================= 自定义组件 =======================
import { FileUpload, ImageUpload } from '@/components/upload'
import {
  useApiSelect,
  DictSelect,
  DeptSelect,
  IframeComponent,
  AreaSelect
} from '@/components/form-create'
import { Tinymce } from '@/components/tinymce'

const UserSelect = useApiSelect({
  name: 'UserSelect',
  labelField: 'nickname',
  valueField: 'id',
  url: '/system/user/simple-list'
})
const ApiSelect = useApiSelect({
  name: 'ApiSelect'
})
/** 文件上传：设计器不把缺省属性写入表单 JSON，未配置的数量按设计器默认值 5 个，显式配置的数量优先 */
const FcFileUpload = defineComponent({
  name: 'FileUpload',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h(FileUpload, { maxNumber: 5, ...attrs }, slots)
  }
})
/** 多图上传：表单 JSON 的组件类型为 ImagesUpload，对应 ImageUpload 的多图模式 */
const ImagesUpload = defineComponent({
  name: 'ImagesUpload',
  inheritAttrs: false,
  setup(_, { attrs, slots }) {
    return () => h(ImageUpload, { ...attrs, multiple: true }, slots)
  }
})

const components = [
  ElAlert,
  ElTransfer,
  ElAside,
  ElContainer,
  ElDivider,
  ElHeader,
  ElMain,
  ElPopconfirm,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
  ElTreeSelect,
  ElDropdown,
  ElDropdownMenu,
  ElDropdownItem,
  ElBadge,
  ElTag,
  ElText,
  ElMenu,
  ElMenuItem,
  ElFooter,
  ElMessage,
  // ElFormItem,
  // ElOption,
  ImagesUpload,
  DictSelect,
  UserSelect,
  DeptSelect,
  ApiSelect,
  IframeComponent,
  AreaSelect,
  ElCollapse,
  ElCollapseItem,
  ElCard
]

formCreate.use(install)

const installedApps = new WeakSet<App>() // 已安装 form-create 的应用

// 参考 http://www.form-create.com/v3/element-ui/auto-import.html 文档
export const setupFormCreate = (app: App) => {
  if (installedApps.has(app)) {
    return
  }
  installedApps.add(app)
  components.forEach((component) => {
    app.component(component.name!, component)
  })
  // 表单 JSON 的组件类型与 Vue3、Vben 一致
  app.component('Tinymce', Tinymce)
  app.component('ImageUpload', ImageUpload)
  app.component('FileUpload', FcFileUpload)
  app.use(formCreate)
}

/**
 * 按需安装 form-create：在使用 <form-create /> 的组件 setup 中同步调用，保证渲染表单前已注册
 *
 * 注意：不在 main.ts 启动时安装，避免 form-create 进入登录、普通列表等首屏
 */
export const useFormCreate = () => {
  const instance = getCurrentInstance()
  if (instance) {
    setupFormCreate(instance.appContext.app)
  }
}
