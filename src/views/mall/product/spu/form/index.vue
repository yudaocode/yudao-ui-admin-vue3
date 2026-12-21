<!-- 商品新增、编辑和详情页 -->
<script lang="ts" setup>
import type { ProductSpuSaveReqVO } from '@/api/mall/product/spu'

import { createSpu, getSpuDetail, updateSpu } from '@/api/mall/product/spu'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { cloneDeep, yuanToFen, fenToYuan, formatFenToYuan, isEmpty, parseId } from '@/utils'

import DeliveryForm from './modules/delivery-form.vue'
import DescriptionForm from './modules/description-form.vue'
import InfoForm from './modules/info-form.vue'
import OtherForm from './modules/other-form.vue'
import SkuForm from './modules/sku-form.vue'

defineOptions({ name: 'ProductSpuAdd' })

const { t } = useI18n()
const message = useMessage()
const { push, currentRoute } = useRouter()
const { params, name } = useRoute()
const { delView } = useTagsViewStore()

const formLoading = ref(false)
const activeName = ref('info')
const isDetail = ref(false)
const infoRef = ref<InstanceType<typeof InfoForm>>()
const skuRef = ref<InstanceType<typeof SkuForm>>()
const deliveryRef = ref<InstanceType<typeof DeliveryForm>>()
const descriptionRef = ref<InstanceType<typeof DescriptionForm>>()
const otherRef = ref<InstanceType<typeof OtherForm>>()
const formData = ref<Partial<ProductSpuSaveReqVO>>({
  name: '', // 商品名称
  categoryId: undefined, // 商品分类
  keyword: '', // 关键字
  picUrl: '', // 商品封面图
  sliderPicUrls: [], // 商品轮播图
  introduction: '', // 商品简介
  deliveryTypes: [], // 配送方式数组
  deliveryTemplateId: undefined, // 运费模版
  brandId: undefined, // 商品品牌
  specType: false, // 商品规格
  subCommissionType: false, // 分销类型
  skus: [
    {
      name: '', // SKU 名称，提交时会自动使用 SPU 名称
      price: 0, // 商品价格
      marketPrice: 0, // 市场价
      costPrice: 0, // 成本价
      barCode: '', // 商品条码
      picUrl: '', // 图片地址
      stock: 0, // 库存
      weight: 0, // 商品重量
      volume: 0, // 商品体积
      firstBrokeragePrice: 0, // 一级分销的佣金
      secondBrokeragePrice: 0 // 二级分销的佣金
    }
  ],
  description: '', // 商品详情
  sort: 0, // 商品排序
  giveIntegral: 0, // 赠送积分
  virtualSalesCount: 0 // 虚拟销量
})

/** 加载商品详情 */
async function getDetail() {
  if ('ProductSpuDetail' === name) {
    isDetail.value = true
  }
  // 新增
  if (params.id === undefined) {
    return
  }
  // 编辑、详情
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，商品不能为空！')
    close()
    return
  }
  const view = unref(currentRoute) // 发起加载的商品页，失败时只关闭它
  formLoading.value = true
  try {
    const res = (await getSpuDetail(id)) as Partial<ProductSpuSaveReqVO> | null
    if (!res) {
      message.warning('商品不存在')
      close()
      return
    }
    res.skus?.forEach((item: any) => {
      if (isDetail.value) {
        item.price = formatFenToYuan(item.price)
        item.marketPrice = formatFenToYuan(item.marketPrice)
        item.costPrice = formatFenToYuan(item.costPrice)
        item.firstBrokeragePrice = formatFenToYuan(item.firstBrokeragePrice)
        item.secondBrokeragePrice = formatFenToYuan(item.secondBrokeragePrice)
      } else {
        // 回显价格分转元
        item.price = fenToYuan(item.price)
        item.marketPrice = fenToYuan(item.marketPrice)
        item.costPrice = fenToYuan(item.costPrice)
        item.firstBrokeragePrice = fenToYuan(item.firstBrokeragePrice)
        item.secondBrokeragePrice = fenToYuan(item.secondBrokeragePrice)
      }
    })
    formData.value = res
  } catch (error) {
    // 已切到其它页时只移除本页标签，不跳转
    if (unref(currentRoute).fullPath === view.fullPath) {
      close()
    } else {
      delView(view)
    }
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 编辑时商品详情未加载成功，不提交
  if (params.id !== undefined && !formData.value.id) {
    return
  }
  formLoading.value = true
  try {
    // 校验各表单：不通过时子表单已提示并切到对应页签
    for (const subFormRef of [infoRef, skuRef, deliveryRef, descriptionRef, otherRef]) {
      if (!(await subFormRef.value?.validate())) {
        return
      }
    }
    // 深拷贝一份, 这样最终 server 端不满足，不需要影响原始数据
    const deepCopyFormData = cloneDeep(unref(formData.value)) as Partial<ProductSpuSaveReqVO>
    // 校验商品名称不能为空（用于 SKU name）
    if (isEmpty(deepCopyFormData.name)) {
      message.error('商品名称不能为空')
      return
    }
    deepCopyFormData.skus!.forEach((item: any) => {
      // 给sku name赋值（使用商品名称作为 SKU 名称）
      item.name = deepCopyFormData.name
      // sku相关价格元转分
      item.price = yuanToFen(item.price)
      item.marketPrice = yuanToFen(item.marketPrice)
      item.costPrice = yuanToFen(item.costPrice)
      item.firstBrokeragePrice = yuanToFen(item.firstBrokeragePrice)
      item.secondBrokeragePrice = yuanToFen(item.secondBrokeragePrice)
    })
    // 处理轮播图列表
    const newSliderPicUrls: any[] = []
    deepCopyFormData.sliderPicUrls!.forEach((item: any) => {
      // 如果是前端选的图
      typeof item === 'object' ? newSliderPicUrls.push(item.url) : newSliderPicUrls.push(item)
    })
    deepCopyFormData.sliderPicUrls = newSliderPicUrls
    // 提交请求
    const data = deepCopyFormData as ProductSpuSaveReqVO
    if (params.id === undefined) {
      await createSpu(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSpu(data)
      message.success(t('common.updateSuccess'))
    }
    close()
  } finally {
    formLoading.value = false
  }
}

/** 关闭当前页并返回商品列表 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'ProductSpu' })
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <ContentWrap v-loading="formLoading">
    <el-tabs v-model="activeName">
      <el-tab-pane label="基础设置" name="info">
        <InfoForm
          ref="infoRef"
          :is-detail="isDetail"
          :propFormData="formData"
          @update:active-name="(name) => (activeName = name)"
        />
      </el-tab-pane>
      <el-tab-pane label="价格库存" name="sku">
        <SkuForm
          ref="skuRef"
          :is-detail="isDetail"
          :propFormData="formData"
          @update:active-name="(name) => (activeName = name)"
        />
      </el-tab-pane>
      <el-tab-pane label="物流设置" name="delivery">
        <DeliveryForm
          ref="deliveryRef"
          :is-detail="isDetail"
          :propFormData="formData"
          @update:active-name="(name) => (activeName = name)"
        />
      </el-tab-pane>
      <el-tab-pane label="商品详情" name="description">
        <DescriptionForm
          ref="descriptionRef"
          :is-detail="isDetail"
          :propFormData="formData"
          @update:active-name="(name) => (activeName = name)"
        />
      </el-tab-pane>
      <el-tab-pane label="其它设置" name="other">
        <OtherForm
          ref="otherRef"
          :is-detail="isDetail"
          :propFormData="formData"
          @update:active-name="(name) => (activeName = name)"
        />
      </el-tab-pane>
    </el-tabs>
    <el-form>
      <el-form-item style="float: right">
        <el-button v-if="!isDetail" :loading="formLoading" type="primary" @click="submitForm">
          保存
        </el-button>
        <el-button @click="close">返回</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
</template>
