<!-- 装修页面编辑页 -->
<script setup lang="ts">
import type {
  DiyPagePropertyRespVO,
  DiyPagePropertyUpdateRequestVO
} from '@/api/mall/promotion/diy/page'

import { getDiyPageProperty, updateDiyPageProperty } from '@/api/mall/promotion/diy/page'
import { DiyEditor, PAGE_LIBS } from '@/views/mall/promotion/diy/components'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'DiyPageDecorate' })

const message = useMessage()
const { currentRoute } = useRouter()
const { delView } = useTagsViewStore()
const route = useRoute()

const formLoading = ref(false)
const formData = ref<DiyPagePropertyRespVO>()
const formRef = ref()

/** 加载装修页面详情 */
async function getPageDetail(id: any) {
  formLoading.value = true
  try {
    formData.value = await getDiyPageProperty(id)
  } finally {
    formLoading.value = false
  }
}

/** 保存装修页面 */
async function submitForm() {
  // 校验表单
  if (!formRef) return
  // 提交请求
  formLoading.value = true
  try {
    await updateDiyPageProperty(unref(formData) as DiyPagePropertyUpdateRequestVO)
    message.success('保存成功')
  } finally {
    formLoading.value = false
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
  } as unknown as DiyPagePropertyRespVO
  formRef.value?.resetFields()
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
    v-if="formData && !formLoading"
    v-model="formData.property!"
    :title="formData.name"
    :libs="PAGE_LIBS"
    @save="submitForm"
  />
</template>
