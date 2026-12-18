<!-- 商品发布 - 基础设置 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'
import type { PropType } from 'vue'

import type { ProductBrandSimpleRespVO } from '@/api/mall/product/brand'
import type { ProductCategoryRespVO } from '@/api/mall/product/category'
import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { RefreshRight } from '@element-plus/icons-vue'

import { getSimpleBrandList } from '@/api/mall/product/brand'
import { getCategoryList } from '@/api/mall/product/category'
import { useValidator } from '@/hooks/web/useValidator'
import { assignExistingKeys } from '@/utils'
import { defaultProps, handleTree } from '@/utils/tree'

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
const brandList = ref<ProductBrandSimpleRespVO[]>([])
const categoryList = ref<ProductCategoryRespVO[]>([]) // 商品分类树

/** 表单校验 */
async function validate() {
  if (!formRef) {
    return
  }
  try {
    await unref(formRef)?.validate()
    // 校验通过更新数据
    Object.assign(props.propFormData, formData)
  } catch (e) {
    message.error('【基础设置】不完善，请填写相关信息')
    emit('update:activeName', 'info')
    throw e // 目的截断之后的校验
  }
}

/** 加载商品分类树 */
async function refreshCategoryList() {
  const data = await getCategoryList({})
  categoryList.value = handleTree(data, 'id')
}

/** 加载商品品牌列表 */
async function refreshBrandList() {
  brandList.value = await getSimpleBrandList()
}

/** 将传进来的值赋值给 formData */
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
onMounted(async () => {
  await refreshCategoryList()
  await refreshBrandList()
})

defineExpose({ validate })
</script>

<template>
  <el-form ref="formRef" :disabled="isDetail" :model="formData" :rules="rules" label-width="120px">
    <el-form-item label="商品名称" prop="name">
      <el-input
        v-model="formData.name"
        :autosize="{ minRows: 2, maxRows: 2 }"
        :clearable="true"
        :show-word-limit="true"
        class="w-80!"
        maxlength="64"
        placeholder="请输入商品名称"
        type="textarea"
      />
    </el-form-item>
    <el-form-item label="商品分类" prop="categoryId">
      <el-cascader
        v-model="formData.categoryId"
        :options="categoryList"
        :props="defaultProps"
        class="w-80!"
        clearable
        filterable
        placeholder="请选择商品分类"
      />
      <el-button :icon="RefreshRight" @click="refreshCategoryList" class="ml-1" size="small" />
    </el-form-item>
    <el-form-item label="商品品牌" prop="brandId">
      <el-select v-model="formData.brandId" class="w-80!" placeholder="请选择商品品牌">
        <el-option
          v-for="item in brandList"
          :key="item.id"
          :label="item.name"
          :value="item.id as number"
        />
      </el-select>
      <el-button :icon="RefreshRight" @click="refreshBrandList" class="ml-1" size="small" />
    </el-form-item>
    <el-form-item label="商品关键字" prop="keyword">
      <el-input v-model="formData.keyword" class="w-80!" placeholder="请输入商品关键字" />
    </el-form-item>
    <el-form-item label="商品简介" prop="introduction">
      <el-input
        v-model="formData.introduction"
        :autosize="{ minRows: 2, maxRows: 2 }"
        :clearable="true"
        :show-word-limit="true"
        class="w-80!"
        maxlength="128"
        placeholder="请输入商品简介"
        type="textarea"
      />
    </el-form-item>
    <el-form-item label="商品封面图" prop="picUrl">
      <ImageUpload v-model="formData.picUrl" :disabled="isDetail" height="80px" />
    </el-form-item>
    <el-form-item label="商品轮播图" prop="sliderPicUrls">
      <ImageUpload multiple v-model="sliderPicUrls" :disabled="isDetail" />
    </el-form-item>
  </el-form>
</template>
