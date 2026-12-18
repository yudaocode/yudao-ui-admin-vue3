<!-- 文章新增和编辑表单 -->
<script lang="ts" setup>
import type { ProductSpuSimpleRespVO } from '@/api/mall/product/spu'
import type { ArticleSaveReqVO } from '@/api/mall/promotion/article'
import type { ArticleCategorySimpleRespVO } from '@/api/mall/promotion/article-category'
import type { FormInstance } from 'element-plus'

import { getSimpleSpuList } from '@/api/mall/product/spu'
import { createArticle, getArticle, updateArticle } from '@/api/mall/promotion/article'
import { getSimpleArticleCategoryList } from '@/api/mall/promotion/article-category'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions, getIntDictOptions } from '@/utils/dict'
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
  spuId: 0,
  recommendHot: false,
  recommendBanner: false,
  content: undefined
})
const formRules = reactive({
  categoryId: [{ required: true, message: '分类id不能为空', trigger: 'blur' }],
  title: [{ required: true, message: '文章标题不能为空', trigger: 'blur' }],
  picUrl: [{ required: true, message: '文章封面图片地址不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  spuId: [{ required: true, message: '商品关联id不能为空', trigger: 'blur' }],
  recommendHot: [{ required: true, message: '是否热门(小程序)不能为空', trigger: 'blur' }],
  recommendBanner: [{ required: true, message: '是否轮播图(小程序)不能为空', trigger: 'blur' }],
  content: [{ required: true, message: '文章内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const categoryList = ref<ArticleCategorySimpleRespVO[]>([])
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
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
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
    spuId: 0,
    recommendHot: false,
    recommendBanner: false,
    content: undefined
  }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(async () => {
  // 加载文章分类和商品精简列表
  categoryList.value = await getSimpleArticleCategoryList()
  spuList.value = await getSimpleSpuList()
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="70%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <el-row>
        <el-col :span="12">
          <el-form-item label="文章标题" prop="title">
            <el-input v-model="formData.title" placeholder="请输入文章标题" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="文章分类" prop="categoryId">
            <el-select v-model="formData.categoryId" placeholder="请选择">
              <el-option
                v-for="item in categoryList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="文章作者" prop="author">
            <el-input v-model="formData.author" placeholder="请输入文章作者" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="文章简介" prop="introduction">
            <el-input v-model="formData.introduction" placeholder="请输入文章简介" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="文章封面" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" height="80px" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="排序" prop="sort">
            <el-input-number v-model="formData.sort" :min="0" clearable controls-position="right" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="状态" prop="status">
            <el-radio-group v-model="formData.status">
              <el-radio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="是否热门" prop="recommendHot">
            <el-radio-group v-model="formData.recommendHot">
              <el-radio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="是否轮播图" prop="recommendBanner">
            <el-radio-group v-model="formData.recommendBanner">
              <el-radio
                v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
                :key="String(dict.value)"
                :value="dict.value"
              >
                {{ dict.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="商品关联" prop="spuId">
            <el-tag v-if="formData.spuId" class="mr-10px">
              {{ spuList.find((item) => item.id === formData.spuId)?.name }}
            </el-tag>
            <el-button @click="spuSelectRef?.open()">选择商品</el-button>
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="文章内容">
            <Editor v-model="formData.content" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <SpuSelect ref="spuSelectRef" @confirm="selectSpu" />
</template>
