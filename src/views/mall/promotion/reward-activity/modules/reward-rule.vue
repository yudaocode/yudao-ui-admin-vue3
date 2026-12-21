<!-- 满减送活动规则组件 -->
<script lang="ts" setup>
import type { RewardActivitySaveReqVO } from '@/api/mall/promotion/reward/reward-activity'

import { useVModel } from '@vueuse/core'

import { PromotionConditionTypeEnum } from '@/utils/constants'
import { isEmpty } from '@/utils'

import RewardRuleCouponSelect from './reward-rule-coupon-select.vue'

defineOptions({ name: 'RewardRule' })

const props = defineProps<{
  modelValue: Partial<RewardActivitySaveReqVO>
}>()

const emits = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'deleteRule', v: number): void
}>()

const formData = useVModel(props, 'modelValue', emits) // 活动数据
const rewardRuleCouponSelectRef = ref<InstanceType<typeof RewardRuleCouponSelect>[]>()

/** 删除优惠规则 */
function deleteRule(ruleIndex: number) {
  formData.value.rules?.splice(ruleIndex, 1)
}

/** 添加优惠规则 */
function addRule() {
  if (isEmpty(formData.value.rules)) {
    formData.value.rules = []
  }
  formData.value.rules!.push({
    limit: 0,
    discountPrice: 0,
    freeDelivery: false,
    point: 0
  })
}

/** 设置规则优惠券：提交时调用 */
function setRuleCoupon() {
  if (isEmpty(rewardRuleCouponSelectRef.value)) {
    return
  }

  rewardRuleCouponSelectRef.value?.forEach((item) => item.setGiveCouponList())
}

defineExpose({ setRuleCoupon })
</script>

<template>
  <ElRow>
    <template v-if="formData.rules">
      <ElCol v-for="(rule, index) in formData.rules" :key="index" :span="24">
        <span class="font-bold">活动层级{{ index + 1 }}</span>
        <ElButton v-if="index !== 0" link type="danger" @click="deleteRule(index)"> 删除 </ElButton>
        <ElForm ref="formRef" :model="rule">
          <ElFormItem label="优惠门槛:" label-width="100px" prop="limit">
            满
            <ElInputNumber
              v-if="PromotionConditionTypeEnum.PRICE.type === formData.conditionType"
              v-model="rule.limit"
              :min="0"
              :precision="2"
              :step="0.1"
              class="w-150px! p-x-20px!"
              placeholder=""
              type="number"
              controls-position="right"
            />
            <ElInput
              v-else
              v-model="rule.limit"
              :min="0"
              class="w-150px! p-x-20px!"
              placeholder=""
              type="number"
            />
            {{ PromotionConditionTypeEnum.PRICE.type === formData.conditionType ? '元' : '件' }}
          </ElFormItem>
          <ElFormItem label="优惠内容:" label-width="100px">
            <ElCol :span="24">
              订单金额优惠
              <ElFormItem>
                减
                <ElInputNumber
                  v-model="rule.discountPrice"
                  :min="0"
                  :precision="2"
                  :step="0.1"
                  class="w-150px! p-x-20px!"
                  controls-position="right"
                />
                元
              </ElFormItem>
            </ElCol>
            <ElCol :span="24">
              <span>包邮：</span>
              <ElSwitch
                v-model="rule.freeDelivery"
                active-text="是"
                inactive-text="否"
                inline-prompt
              />
            </ElCol>
            <ElCol :span="24">
              <span>送积分：</span>
              <ElFormItem>
                送
                <ElInput
                  v-model="rule.point"
                  class="w-150px! p-x-20px!"
                  placeholder=""
                  type="number"
                />
                积分
              </ElFormItem>
            </ElCol>
            <ElCol :span="24">
              <span>送优惠券：</span>
              <RewardRuleCouponSelect ref="rewardRuleCouponSelectRef" v-model="rule!" />
            </ElCol>
          </ElFormItem>
        </ElForm>
      </ElCol>
    </template>
    <ElCol :span="24" class="mt-10px">
      <ElButton type="primary" @click="addRule">添加优惠规则</ElButton>
    </ElCol>
    <ElCol :span="24">
      <ElTag type="warning"> 赠送积分为 0 时不赠送。未选优惠券时不赠送。</ElTag>
    </ElCol>
  </ElRow>
</template>
