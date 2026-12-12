<!-- 装修模板编辑页 -->
<script lang="ts" setup>
// TODO @疯狂：要不要建个 decorate 目录，然后挪进去，改成 index.vue，这样可以更明确看到是个独立界面哈，更好找
import type {
  DiyPagePropertyRespVO,
  DiyPagePropertyUpdateRequestVO
} from '@/api/mall/promotion/diy/page'
import type { DiyTemplatePropertyRespVO } from '@/api/mall/promotion/diy/template'
import type { DiyComponentLibrary } from '@/views/mall/promotion/diy/components'

import { toNumber } from 'lodash-es'

import { updateDiyPageProperty } from '@/api/mall/promotion/diy/page'
import {
  getDiyTemplateProperty,
  updateDiyTemplateProperty
} from '@/api/mall/promotion/diy/template'
import { DiyEditor, PAGE_LIBS } from '@/views/mall/promotion/diy/components' // 商城的 DIY 组件，在 DiyEditor 目录下
import { useTagsViewStore } from '@/store/modules/tagsView'
import { getTenantId } from '@/utils/auth'
import { isEmpty } from '@/utils/is'

defineOptions({ name: 'DiyTemplateDecorate' })

const DIY_PAGE_INDEX_KEY = 'diy_page_index' // 无感刷新：记录当前编辑页面的 sessionStorage 标识

const message = useMessage()
const { currentRoute } = useRouter()
const { delView } = useTagsViewStore()

const selectedTemplateItem = ref(0) // 左上角工具栏当前选中项
const templateItems = reactive([
  { name: '基础设置', icon: 'ep:iphone' },
  { name: '首页', icon: 'ep:home-filled' },
  { name: '我的', icon: 'ep:user-filled' }
])

const formLoading = ref(false)
const formData = ref<DiyTemplatePropertyRespVO>()
const formRef = ref()
const currentFormData = ref<DiyTemplatePropertyRespVO | DiyPagePropertyRespVO>({
  property: ''
} as unknown as DiyPagePropertyRespVO) // 当前编辑的属性
const currentFormDataMap = ref<Map<string, DiyTemplatePropertyRespVO | DiyPagePropertyRespVO>>(
  new Map()
) // templateItem 对应的缓存
const previewUrl = ref('') // 商城 H5 预览地址

const templateLibs = [] as DiyComponentLibrary[] // 模板组件库
const libs = ref<DiyComponentLibrary[]>(templateLibs)

/** 加载装修模板详情 */
async function getPageDetail(id: any) {
  formLoading.value = true
  try {
    formData.value = await getDiyTemplateProperty(id)
    // 拼接手机预览链接
    const domain = import.meta.env.VITE_MALL_H5_DOMAIN
    previewUrl.value = `${domain}?templateId=${formData.value.id}&tenantId=${getTenantId()}`
  } finally {
    formLoading.value = false
  }
}

/** 切换模板选项 */
function handleTemplateItemChange(val: number) {
  // 缓存模版编辑数据
  currentFormDataMap.value.set(
    templateItems[selectedTemplateItem.value].name,
    currentFormData.value!
  )
  // 读取模版缓存
  const data = currentFormDataMap.value.get(templateItems[val].name)

  // 切换模版
  selectedTemplateItem.value = val
  // 编辑模板
  if (val === 0) {
    libs.value = templateLibs
    currentFormData.value = (isEmpty(data) ? formData.value : data) as
      DiyTemplatePropertyRespVO | DiyPagePropertyRespVO
    return
  }

  // 编辑页面
  libs.value = PAGE_LIBS
  currentFormData.value = (
    isEmpty(data)
      ? formData.value!.pages.find(
          (page: DiyPagePropertyRespVO) => page.name === templateItems[val].name
        )
      : data
  ) as DiyTemplatePropertyRespVO | DiyPagePropertyRespVO
}

/** 保存装修模板 */
async function submitForm() {
  // 校验表单
  if (!formRef) return
  // 提交请求
  formLoading.value = true
  try {
    // 对所有的 templateItems 都进行保存，有缓存则保存缓存，解决都有修改时只保存了当前所编辑的 templateItem，导致装修效果存在差异
    for (let i = 0; i < templateItems.length; i++) {
      const data = currentFormDataMap.value.get(templateItems[i].name) as any
      // 情况一：基础设置
      if (i === 0) {
        // 提交模板属性
        await updateDiyTemplateProperty(isEmpty(data) ? unref(formData)! : data)
        continue
      }
      // 提交页面属性
      // 情况二：提交当前正在编辑的页面
      if (currentFormData.value?.name.includes(templateItems[i].name)) {
        await updateDiyPageProperty(unref(currentFormData) as DiyPagePropertyUpdateRequestVO)
        continue
      }
      // 情况三：提交页面编辑缓存
      if (!isEmpty(data)) {
        await updateDiyPageProperty(data!)
      }
    }
    message.success('保存成功')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: '',
    used: false,
    usedTime: undefined,
    remark: '',
    previewPicUrls: [],
    property: '',
    pages: []
  } as unknown as DiyTemplatePropertyRespVO
  formRef.value?.resetFields()
}

/** 编辑器重置时，记录当前编辑的页面 */
function handleEditorReset() {
  return storePageIndex()
}

//#region 无感刷新
/** 1. 记录当前编辑的页面 */
function storePageIndex() {
  return sessionStorage.setItem(DIY_PAGE_INDEX_KEY, `${selectedTemplateItem.value}`)
}

/** 2. 恢复重置前编辑的页面 */
function recoverPageIndex() {
  // 恢复重置前的页面，默认是第一个页面
  const pageIndex = toNumber(sessionStorage.getItem(DIY_PAGE_INDEX_KEY)) || 0
  // 移除标记
  sessionStorage.removeItem(DIY_PAGE_INDEX_KEY)

  // 重新初始化数据
  currentFormData.value = formData.value as DiyTemplatePropertyRespVO | DiyPagePropertyRespVO
  currentFormDataMap.value = new Map<string, DiyTemplatePropertyRespVO | DiyPagePropertyRespVO>()
  // 切换页面
  if (pageIndex !== selectedTemplateItem.value) {
    handleTemplateItemChange(pageIndex)
  }
}
//#endregion

/** 初始化 */
onMounted(async () => {
  resetForm()
  if (!currentRoute.value.params.id) {
    message.warning('参数错误，页面编号不能为空！')
    delView(unref(currentRoute))
    return
  }

  // 查询详情
  await getPageDetail(currentRoute.value.params.id)
  // 恢复重置前的页面
  recoverPageIndex()
})
</script>

<template>
  <DiyEditor
    v-if="formData && !formLoading"
    v-model="currentFormData!.property!"
    :libs="libs"
    :preview-url="previewUrl"
    :show-navigation-bar="selectedTemplateItem !== 0"
    :show-page-config="selectedTemplateItem !== 0"
    :show-tab-bar="selectedTemplateItem === 0"
    :title="templateItems[selectedTemplateItem].name"
    @reset="handleEditorReset"
    @save="submitForm"
  >
    <template #toolBarLeft>
      <el-radio-group
        :model-value="selectedTemplateItem"
        class="h-full!"
        @change="handleTemplateItemChange"
      >
        <el-tooltip v-for="(item, index) in templateItems" :key="index" :content="item.name">
          <el-radio-button :value="index">
            <Icon :icon="item.icon" :size="24" />
          </el-radio-button>
        </el-tooltip>
      </el-radio-group>
    </template>
  </DiyEditor>
</template>
