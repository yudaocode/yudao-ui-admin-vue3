<!-- 文章新增和编辑表单 -->
<script lang="ts" setup>
import type { ProductSpuSimpleRespVO } from '@/api/mall/product/spu'
import type { ArticleSaveReqVO } from '@/api/mall/promotion/article'
import type { FormInstance } from 'element-plus'

import { getSimpleSpuList } from '@/api/mall/product/spu'
import { createArticle, getArticle, updateArticle } from '@/api/mall/promotion/article'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
import { ArticleCategorySelect } from '@/views/mall/promotion/article/category/components'
import { SpuSelect } from '@/views/mall/promotion/components'

defineOptions({ name: 'PromotionArticleForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}文章`)
const formLoading = ref(false)
const formData = ref<Partial<ArticleSaveReqVO>>({
  id: undefined,
  categoryId: undefined,
  title: undefined,
  author: undefined,
  picUrl: undefined,
  introduction: undefined,
  sort: 0,
  status: 0,
  spuId: undefined,
  recommendHot: false,
  recommendBanner: false,
  content: undefined
})
const formRules = reactive({
  categoryId: [{ required: true, message: '分类id不能为空', trigger: 'change' }],
  title: [{ required: true, message: '文章标题不能为空', trigger: 'blur' }],
  picUrl: [{ required: true, message: '文章封面图片地址不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  spuId: [{ required: true, message: '关联商品不能为空', trigger: 'blur' }],
  recommendHot: [{ required: true, message: '是否热门(小程序)不能为空', trigger: 'blur' }],
  recommendBanner: [{ required: true, message: '是否轮播图(小程序)不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '文章内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const spuList = ref<ProductSpuSimpleRespVO[]>([])
const spuSelectRef = ref<InstanceType<typeof SpuSelect>>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getArticle(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 选择关联商品 */
function selectSpu(spuId: number) {
  formData.value.spuId = spuId
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ArticleSaveReqVO
    if (!formData.value.id) {
      await createArticle(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateArticle(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    categoryId: undefined,
    title: undefined,
    author: undefined,
    picUrl: undefined,
    introduction: undefined,
    sort: 0,
    status: 0,
    spuId: undefined,
    recommendHot: false,
    recommendBanner: false,
    content: undefined
  }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(async () => {
  spuList.value = await getSimpleSpuList()
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="70%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="文章标题" prop="title">
            <ElInput v-model="formData.title" placeholder="请输入文章标题" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="文章分类" prop="categoryId">
            <ArticleCategorySelect v-model="formData.categoryId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="文章作者" prop="author">
            <ElInput v-model="formData.author" placeholder="请输入文章作者" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="文章简介" prop="introduction">
            <ElInput v-model="formData.introduction" placeholder="请输入文章简介" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="文章封面" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" height="80px" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="排序" prop="sort">
            <ElInputNumber v-model="formData.sort" :min="0" clearable controls-position="right" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="是否热门" prop="recommendHot">
            <ElRadioGroup v-model="formData.recommendHot">
              <ElRadio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="是否轮播图" prop="recommendBanner">
            <ElRadioGroup v-model="formData.recommendBanner">
              <ElRadio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="商品关联" prop="spuId">
            <ElTag v-if="formData.spuId" class="mr-10px">
              {{ spuList.find((item) => item.id === formData.spuId)?.name }}
            </ElTag>
            <ElButton @click="spuSelectRef?.open()">选择商品</ElButton>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="文章内容">
            <Editor v-model="formData.content" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
  <SpuSelect ref="spuSelectRef" @confirm="selectSpu" />
</template>
