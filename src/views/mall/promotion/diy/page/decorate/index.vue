<!-- 装修页面编辑页 -->
<script setup lang="ts">
import type {
  DiyPagePropertyRespVO,
  DiyPagePropertyUpdateRequestVO
} from '@/api/mall/promotion/diy/page'

import { ElLoading } from 'element-plus'

import { getDiyPageProperty, updateDiyPageProperty } from '@/api/mall/promotion/diy/page'
import { DiyEditor, PAGE_LIBS } from '@/views/mall/promotion/diy/components'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'DiyPageDecorate' })

const message = useMessage()
const { t } = useI18n()
const { currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const route = useRoute()
const reload = inject<() => void>('reload') // 布局提供的无感刷新

const formData = ref<Partial<DiyPagePropertyRespVO>>()
const formRef = ref()

/** 加载装修页面详情 */
async function getPageDetail(id: any) {
  const loadingInstance = ElLoading.service({ text: '加载中...' })
  try {
    formData.value = await getDiyPageProperty(id)
  } finally {
    loadingInstance.close()
  }
}

/** 保存装修页面 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  // 提交请求：用全屏遮罩代替卸载编辑器，保留当前选中的组件
  const loadingInstance = ElLoading.service({ text: '保存中...' })
  try {
    await updateDiyPageProperty(unref(formData) as DiyPagePropertyUpdateRequestVO)
    message.success(t('common.saveSuccess'))
  } finally {
    loadingInstance.close()
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    templateId: undefined,
    name: '',
    remark: '',
    previewPicUrls: [],
    property: ''
  }
  formRef.value?.resetFields()
}

/** 编辑器重置时，重新加载当前页 */
function handleEditorReset() {
  reload?.()
}

/** 初始化 */
onMounted(() => {
  resetForm()
  if (!route.params.id) {
    message.warning('参数错误，页面编号不能为空！')
    delView(unref(currentRoute))
    return
  }
  getPageDetail(route.params.id)
})
</script>

<template>
  <DiyEditor
    v-if="formData?.id"
    v-model="formData.property!"
    :title="formData.name"
    :libs="PAGE_LIBS"
    @reset="handleEditorReset"
    @save="submitForm"
  />
</template>
