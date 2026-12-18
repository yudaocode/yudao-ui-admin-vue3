<!-- 满减送活动新增和编辑表单 -->
<script lang="ts" setup>
import type {
  RewardActivityRuleVO,
  RewardActivitySaveReqVO
} from '@/api/mall/promotion/reward/reward-activity'
import type { FormInstance, FormRules } from 'element-plus'

import {
  createRewardActivity,
  getRewardActivity,
  updateRewardActivity
} from '@/api/mall/promotion/reward/reward-activity'
import { cloneDeep, fenToYuan, yuanToFen } from '@/utils'
import { DICT_TYPE, PromotionConditionTypeEnum, PromotionProductScopeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ProductCategorySelect } from '@/views/mall/product/category/components'
import { SpuShowcase } from '@/views/mall/product/spu/components'

import RewardRule from './reward-rule.vue'

defineOptions({ name: 'PromotionRewardActivityForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}满减送活动`)
const formLoading = ref(false)
/** 表单数据：后端 VO + 仅前端使用的活动时间段、商品/分类选择 */
type RewardActivityFormData = Partial<RewardActivitySaveReqVO> & {
  startAndEndTime?: Date[]
  productSpuIds: number[]
  productCategoryIds: number[]
}
const formData = ref<RewardActivityFormData>({
  conditionType: PromotionConditionTypeEnum.PRICE.type,
  productScope: PromotionProductScopeEnum.ALL.scope,
  productScopeValues: [],
  productCategoryIds: [],
  productSpuIds: [],
  rules: []
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '活动名称不能为空', trigger: 'blur' }],
  startAndEndTime: [{ required: true, message: '活动时间不能为空', trigger: 'blur' }],
  conditionType: [{ required: true, message: '条件类型不能为空', trigger: 'change' }],
  rules: [
    {
      validator: (_rule, value: RewardActivityRuleVO[] | undefined, callback) => {
        const isPrice = formData.value.conditionType === PromotionConditionTypeEnum.PRICE.type
        for (const [index, item] of (value ?? []).entries()) {
          const level = `活动层级${index + 1}：`
          // 满 N 元按提交时元转分的结果判断，满 N 件按整数件数原值提交
          if (isPrice) {
            if (yuanToFen(item.limit || 0) < 1) {
              callback(new Error(`${level}优惠门槛必须大于等于 0.01 元`))
              return
            }
          } else if (!Number.isInteger(Number(item.limit)) || Number(item.limit) < 1) {
            callback(new Error(`${level}优惠门槛必须是大于等于 1 的整数`))
            return
          }
          if (yuanToFen(item.discountPrice || 0) < 1) {
            callback(new Error(`${level}优惠价格必须大于等于 0.01 元`))
            return
          }
          // 积分可不填或填 0（都不赠送），填写时必须是非负整数
          const point = `${item.point ?? ''}`
          if (point !== '' && (!Number.isInteger(Number(point)) || Number(point) < 0)) {
            callback(new Error(`${level}赠送的积分必须是大于等于 0 的整数`))
            return
          }
        }
        callback()
      }
    }
  ],
  productScope: [{ required: true, message: '商品范围不能为空', trigger: 'blur' }],
  productSpuIds: [{ required: true, message: '商品不能为空', trigger: 'blur' }],
  productCategoryIds: [{ required: true, message: '商品分类不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const rewardRuleRef = ref<InstanceType<typeof RewardRule>>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data: RewardActivityFormData = {
        productScopeValues: [],
        productCategoryIds: [],
        productSpuIds: [],
        ...(await getRewardActivity(id))
      }
      // 转区段时间
      if (data.startTime && data.endTime) {
        data.startAndEndTime = [data.startTime, data.endTime]
      }
      // 规则分转元
      data.rules?.forEach((item: any) => {
        item.discountPrice = fenToYuan(item.discountPrice || 0)
        if (data.conditionType === PromotionConditionTypeEnum.PRICE.type) {
          item.limit = fenToYuan(item.limit || 0)
        }
      })
      formData.value = data
      // 获得商品范围
      await getProductScope()
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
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
    // 设置活动规则优惠券
    rewardRuleRef.value?.setRuleCoupon()
    const data = cloneDeep(formData.value)
    // 时间段转换
    data.startTime = data.startAndEndTime![0]
    data.endTime = data.startAndEndTime![1]
    delete data.startAndEndTime
    // 规则元转分
    data.rules?.forEach((item) => {
      item.discountPrice = yuanToFen(item.discountPrice || 0)
      if (data.conditionType === PromotionConditionTypeEnum.PRICE.type) {
        item.limit = yuanToFen(item.limit || 0)
      }
    })
    // 设置商品范围
    setProductScopeValues(data)
    // 提交请求
    if (!formData.value.id) {
      await createRewardActivity(data as RewardActivitySaveReqVO)
      message.success(t('common.createSuccess'))
    } else {
      await updateRewardActivity(data as RewardActivitySaveReqVO)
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
    conditionType: PromotionConditionTypeEnum.PRICE.type,
    productScope: PromotionProductScopeEnum.ALL.scope,
    productScopeValues: [],
    productCategoryIds: [],
    productSpuIds: [],
    rules: []
  }
}

/** 获得商品范围 */
async function getProductScope() {
  switch (formData.value.productScope) {
    case PromotionProductScopeEnum.SPU.scope:
      // 设置商品编号
      formData.value.productSpuIds = formData.value.productScopeValues!
      break
    case PromotionProductScopeEnum.CATEGORY.scope:
      await nextTick()
      // 设置品类编号
      formData.value.productCategoryIds = formData.value.productScopeValues!
      break
    default:
      break
  }
}

/** 设置商品范围 */
function setProductScopeValues(data: any) {
  switch (formData.value.productScope) {
    case PromotionProductScopeEnum.SPU.scope:
      data.productScopeValues = formData.value.productSpuIds
      break
    case PromotionProductScopeEnum.CATEGORY.scope:
      data.productScopeValues = formData.value.productCategoryIds
      break
    default:
      break
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="65%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="活动名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入活动名称" />
      </el-form-item>
      <el-form-item label="活动时间" prop="startAndEndTime">
        <el-date-picker
          v-model="formData.startAndEndTime"
          :end-placeholder="t('common.endTimeText')"
          :start-placeholder="t('common.startTimeText')"
          range-separator="-"
          type="datetimerange"
          value-format="x"
        />
      </el-form-item>
      <el-form-item label="条件类型" prop="conditionType">
        <el-radio-group v-model="formData.conditionType">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.PROMOTION_CONDITION_TYPE)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="优惠设置" prop="rules">
        <RewardRule ref="rewardRuleRef" v-model="formData" />
      </el-form-item>
      <el-form-item label="活动范围" prop="productScope">
        <el-radio-group v-model="formData.productScope">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.PROMOTION_PRODUCT_SCOPE)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="formData.productScope === PromotionProductScopeEnum.SPU.scope"
        prop="productSpuIds"
      >
        <SpuShowcase v-model="formData.productSpuIds" />
      </el-form-item>
      <el-form-item
        v-if="formData.productScope === PromotionProductScopeEnum.CATEGORY.scope"
        label="分类"
        prop="productCategoryIds"
      >
        <ProductCategorySelect v-model="formData.productCategoryIds" :multiple="true" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
