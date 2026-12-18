<!-- 满减送活动规则的赠送优惠券选择 -->
<script lang="ts" setup>
import type { CouponTemplateRespVO } from '@/api/mall/promotion/coupon/coupon-template'
import type { RewardActivityRuleVO } from '@/api/mall/promotion/reward/reward-activity'

import { useVModel } from '@vueuse/core'

import { getCouponTemplateList } from '@/api/mall/promotion/coupon/coupon-template'
import { DICT_TYPE, CouponTemplateTakeTypeEnum } from '@/utils/constants'
import { isEmpty, parseId } from '@/utils'
import { CouponSelect } from '@/views/mall/promotion/coupon/components'
import { discountFormat } from '@/views/mall/utils'

defineOptions({ name: 'RewardRuleCouponSelect' })

const props = defineProps<{
  modelValue: RewardActivityRuleVO
}>()

const emits = defineEmits<{
  (e: 'update:modelValue', v: any): void
}>()

/** 选择赠送的优惠类型拓展 */
interface GiveCouponVO extends CouponTemplateRespVO {
  giveCount?: number
}

const rewardRule = useVModel(props, 'modelValue', emits)
const list = ref<GiveCouponVO[]>([]) // 选择的优惠券列表
const couponSelectRef = ref<InstanceType<typeof CouponSelect>>()

/** 选择优惠券 */
function selectCoupon() {
  couponSelectRef.value?.open()
}

/** 选择优惠券后的回调 */
function handleCouponChange(val: CouponTemplateRespVO[]) {
  for (const item of val) {
    if (list.value.some((v) => v.id === item.id)) {
      continue
    }
    list.value.push(item)
  }
}

/** 删除优惠券 */
function deleteCoupon(index: number) {
  list.value.splice(index, 1)
}

/** 初始化赠送的优惠券列表 */
async function initGiveCouponList() {
  // 校验优惠券存在
  if (isEmpty(rewardRule.value) || isEmpty(rewardRule.value.giveCouponTemplateCounts)) {
    return
  }
  const templateIds = Object.keys(rewardRule.value.giveCouponTemplateCounts!)
    .map((id) => parseId(id))
    .filter((id) => id !== undefined)
  if (!templateIds.length) {
    return
  }
  const data = await getCouponTemplateList(templateIds)
  if (!data) {
    return
  }
  // 回显
  data.forEach((coupon) => {
    list.value.push({
      ...coupon,
      giveCount: rewardRule.value.giveCouponTemplateCounts![coupon.id]
    })
  })
}

/** 设置赠送的优惠券 */
function setGiveCouponList() {
  if (isEmpty(rewardRule.value)) {
    return
  }
  // 核心：清空 rewardRule.value.giveCouponTemplateCounts，解决删除不生效的问题
  rewardRule.value.giveCouponTemplateCounts = {}

  // 设置优惠券和其数量的对应
  list.value.forEach((rule) => {
    rewardRule.value.giveCouponTemplateCounts![rule.id] = rule.giveCount!
  })
}

/** 初始化 */
onMounted(async () => {
  await nextTick()
  await initGiveCouponList()
})

defineExpose({ setGiveCouponList })
</script>

<template>
  <el-button class="ml-10px" type="text" @click="selectCoupon">添加优惠劵</el-button>

  <div
    v-for="(item, index) in list"
    :key="item.id"
    class="coupon-list-item p-x-10px mb-10px flex justify-between"
  >
    <div class="coupon-list-item-left flex items-center flex-wrap">
      <div class="mr-10px"> 优惠券名称：{{ item.name }}</div>
      <div class="mr-10px">
        范围：
        <DictTag :type="DICT_TYPE.PROMOTION_PRODUCT_SCOPE" :value="item.productScope" />
      </div>
      <div class="flex items-center">
        优惠：
        <DictTag :type="DICT_TYPE.PROMOTION_DISCOUNT_TYPE" :value="item.discountType" />
        {{ discountFormat(item) }}
      </div>
    </div>
    <div class="coupon-list-item-right">
      送
      <el-input v-model="item.giveCount" class="w-150px! p-x-20px!" placeholder="" type="number" />
      张
      <el-button class="ml-20px" link type="danger" @click="deleteCoupon(index)">删除</el-button>
    </div>
  </div>

  <!-- 优惠券选择 -->
  <CouponSelect
    ref="couponSelectRef"
    :take-type="CouponTemplateTakeTypeEnum.ADMIN.type"
    @change="handleCouponChange"
  />
</template>

<style lang="scss" scoped>
.coupon-list-item {
  border: 1px dashed var(--el-border-color-darker);
  border-radius: 8px;
}
</style>
