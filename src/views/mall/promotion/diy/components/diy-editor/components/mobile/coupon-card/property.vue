<script setup lang="ts">
import type { CouponTemplateRespVO } from '@/api/mall/promotion/coupon/coupon-template'

import type { CouponCardProperty } from './config'
import { useVModel } from '@vueuse/core'

import { getCouponTemplateList } from '@/api/mall/promotion/coupon/coupon-template'
import { formatFenToYuan, percentToDiscount } from '@/utils'
import { CouponTemplateTakeTypeEnum, PromotionDiscountTypeEnum } from '@/utils/constants'
import { CouponSelect } from '@/views/mall/promotion/coupon/components'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'

import ComponentContainerProperty from '../../component-container-property.vue'

// 优惠券卡片属性面板
defineOptions({ name: 'CouponCardProperty' })

const props = defineProps<{ modelValue: CouponCardProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: CouponCardProperty] }>()
const formData = useVModel(props, 'modelValue', emit)

const couponList = ref<CouponTemplateRespVO[]>([])
const couponSelectDialog = ref<InstanceType<typeof CouponSelect>>()
/** 添加优惠券 */
function handleAddCoupon() {
  couponSelectDialog.value?.open()
}

/** 选择优惠券后同步优惠券编号 */
function handleCouponSelect() {
  formData.value.couponIds = couponList.value.map((coupon) => coupon.id)
}

watch(
  () => formData.value.couponIds,
  async () => {
    if (formData.value.couponIds?.length > 0) {
      couponList.value = await getCouponTemplateList(formData.value.couponIds)
    }
  },
  {
    immediate: true,
    deep: true
  }
)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <ElForm label-width="80px" :model="formData">
      <ElCard header="优惠券列表" class="property-group" shadow="never">
        <div
          v-for="(coupon, index) in couponList"
          :key="index"
          class="flex items-center justify-between"
        >
          <ElText size="large" truncated>{{ coupon.name }}</ElText>
          <ElText type="info" truncated>
            <span v-if="coupon.usePrice > 0">满{{ formatFenToYuan(coupon.usePrice) }}元，</span>
            <span v-if="coupon.discountType === PromotionDiscountTypeEnum.PRICE.type">
              减{{ formatFenToYuan(coupon.discountPrice) }}元
            </span>
            <span v-else-if="coupon.discountPercent != null">
              打{{ percentToDiscount(coupon.discountPercent) }}折
            </span>
          </ElText>
        </div>
        <ElFormItem label-width="0">
          <ElButton @click="handleAddCoupon" type="primary" plain class="m-t-8px w-full">
            <Icon icon="ep:plus" class="mr-5px" /> 添加
          </ElButton>
        </ElFormItem>
      </ElCard>
      <ElCard header="优惠券样式" class="property-group" shadow="never">
        <ElFormItem label="列数" prop="columns">
          <ElRadioGroup v-model="formData.columns">
            <ElTooltip class="item" content="一列" placement="bottom">
              <ElRadioButton :value="1">
                <Icon icon="fluent:text-column-one-24-filled" />
              </ElRadioButton>
            </ElTooltip>
            <ElTooltip class="item" content="二列" placement="bottom">
              <ElRadioButton :value="2">
                <Icon icon="fluent:text-column-two-24-filled" />
              </ElRadioButton>
            </ElTooltip>
            <ElTooltip class="item" content="三列" placement="bottom">
              <ElRadioButton :value="3">
                <Icon icon="fluent:text-column-three-24-filled" />
              </ElRadioButton>
            </ElTooltip>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="背景图片" prop="bgImg">
          <ImageUpload v-model="formData.bgImg" height="80px" width="100%" class="min-w-160px" />
        </ElFormItem>
        <ElFormItem label="文字颜色" prop="textColor">
          <ColorInput v-model="formData.textColor" />
        </ElFormItem>
        <ElFormItem label="按钮背景" prop="button.bgColor">
          <ColorInput v-model="formData.button.bgColor" />
        </ElFormItem>
        <ElFormItem label="按钮文字" prop="button.color">
          <ColorInput v-model="formData.button.color" />
        </ElFormItem>
        <ElFormItem label="间隔" prop="space">
          <ElSlider
            v-model="formData.space"
            :max="100"
            :min="0"
            show-input
            input-size="small"
            :show-input-controls="false"
          />
        </ElFormItem>
      </ElCard>
    </ElForm>
  </ComponentContainerProperty>
  <!-- 优惠券选择 -->
  <CouponSelect
    ref="couponSelectDialog"
    v-model:multiple-selection="couponList"
    :take-type="CouponTemplateTakeTypeEnum.USER.type"
    @change="handleCouponSelect"
  />
</template>
