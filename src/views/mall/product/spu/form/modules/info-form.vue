<!-- 商品发布 - 基础设置 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductCategoryRespVO } from '@/api/mall/product/category'
import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { RefreshRight } from '@element-plus/icons-vue'

import { getCategoryList } from '@/api/mall/product/category'
import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'
import { handleTree } from '@/utils/tree'
import { ProductCategorySelect } from '@/views/mall/product/category/components'
import { BrandSelect } from '@/views/mall/product/brand/components'

defineOptions({ name: 'ProductSpuInfoForm' })

const props = defineProps({
  propFormData: {
    type: Object as PropType<Partial<ProductSpuSaveReqVO>>,
    default: () => {}
  },
  isDetail: { type: Boolean, default: false } // 是否作为详情组件
})
const emit = defineEmits<{ 'update:activeName': [value: string] }>()

const message = useMessage()

const formRef = ref<FormInstance>()
const formData = reactive<Partial<ProductSpuSaveReqVO>>({
  name: '', // 商品名称
  categoryId: undefined, // 商品分类
  keyword: '', // 关键字
  picUrl: '', // 商品封面图
  sliderPicUrls: [], // 商品轮播图
  introduction: '', // 商品简介
  brandId: undefined // 商品品牌
})
const sliderPicUrls = computed({
  get: () => formData.sliderPicUrls || [],
  set: (value: string[]) => {
    formData.sliderPicUrls = value
  }
})
const { required } = useValidator()
const rules = reactive({
  name: [required()],
  categoryId: [required()],
  keyword: [required()],
  introduction: [required()],
  picUrl: [required()],
  sliderPicUrls: [required()],
  brandId: [required()]
})
const brandSelectRef = ref<InstanceType<typeof BrandSelect>>()
const categoryList = ref<ProductCategoryRespVO[]>([]) // 商品分类树

/** 表单校验 */
async function validate() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    message.error('【基础设置】不完善，请填写相关信息')
    emit('update:activeName', 'info')
    return false
  }
  // 校验通过更新数据
  Object.assign(props.propFormData, formData)
  return true
}

/** 加载商品分类树 */
async function refreshCategoryList() {
  const data = await getCategoryList({})
  categoryList.value = handleTree(data, 'id')
}

watch(
  () => props.propFormData,
  (data) => {
    if (!data) {
      return
    }
    assignExistingKeys(formData, data)
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(refreshCategoryList)

defineExpose({ validate })
</script>

<template>
  <ElForm ref="formRef" :disabled="isDetail" :model="formData" :rules="rules" label-width="120px">
    <ElFormItem label="商品名称" prop="name">
      <ElInput
        v-model="formData.name"
        :autosize="{ minRows: 2, maxRows: 2 }"
        :clearable="true"
        :show-word-limit="true"
        class="w-80!"
        maxlength="64"
        placeholder="请输入商品名称"
        type="textarea"
      />
    </ElFormItem>
    <ElFormItem label="商品分类" prop="categoryId">
      <ProductCategorySelect
        v-model="formData.categoryId"
        :options="categoryList"
        class="w-80!"
        clearable
        filterable
      />
      <ElButton :icon="RefreshRight" @click="refreshCategoryList" class="ml-1" size="small" />
    </ElFormItem>
    <ElFormItem label="商品品牌" prop="brandId">
      <BrandSelect ref="brandSelectRef" v-model="formData.brandId" class="w-80!" />
      <ElButton :icon="RefreshRight" @click="brandSelectRef?.refresh()" class="ml-1" size="small" />
    </ElFormItem>
    <ElFormItem label="商品关键字" prop="keyword">
      <ElInput v-model="formData.keyword" class="w-80!" placeholder="请输入商品关键字" />
    </ElFormItem>
    <ElFormItem label="商品简介" prop="introduction">
      <ElInput
        v-model="formData.introduction"
        :autosize="{ minRows: 2, maxRows: 2 }"
        :clearable="true"
        :show-word-limit="true"
        class="w-80!"
        maxlength="128"
        placeholder="请输入商品简介"
        type="textarea"
      />
    </ElFormItem>
    <ElFormItem label="商品封面图" prop="picUrl">
      <ImageUpload v-model="formData.picUrl" :disabled="isDetail" height="80px" />
    </ElFormItem>
    <ElFormItem label="商品轮播图" prop="sliderPicUrls">
      <ImageUpload multiple v-model="sliderPicUrls" :disabled="isDetail" />
    </ElFormItem>
  </ElForm>
</template>
