<!-- 交易中心配置页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { TradeConfigRespVO, TradeConfigSaveReqVO } from '@/api/mall/trade/config'

import { cloneDeep, fenToYuan, yuanToFen } from '@/utils'

import { getConfig, updateConfig } from '@/api/mall/trade/config'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'TradeConfig' })

const message = useMessage()
const { t } = useI18n()

const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<Partial<TradeConfigRespVO> & { brokeragePosterUrls: string[] }>({
  id: undefined,
  afterSaleRefundReasons: [],
  afterSaleReturnReasons: [],
  deliveryExpressFreeEnabled: false,
  deliveryExpressFreePrice: 0,
  deliveryPickUpEnabled: false,
  brokerageEnabled: false,
  brokerageEnabledCondition: undefined,
  brokerageBindMode: undefined,
  brokeragePosterUrls: [],
  brokerageFirstPercent: 0,
  brokerageSecondPercent: 0,
  brokerageWithdrawMinPrice: 0,
  brokerageWithdrawFeePercent: 0,
  brokerageFrozenDays: 0,
  brokerageWithdrawTypes: []
})
const formRules = reactive({
  afterSaleRefundReasons: [{ required: true, message: '退款理由不能为空', trigger: 'change' }],
  afterSaleReturnReasons: [{ required: true, message: '退货理由不能为空', trigger: 'change' }],
  deliveryExpressFreePrice: [{ required: true, message: '满额包邮不能为空', trigger: 'blur' }],
  brokerageEnabledCondition: [{ required: true, message: '分佣模式不能为空', trigger: 'blur' }],
  brokerageBindMode: [{ required: true, message: '分销关系绑定模式不能为空', trigger: 'blur' }],
  brokerageFirstPercent: [{ required: true, message: '一级返佣比例不能为空', trigger: 'blur' }],
  brokerageSecondPercent: [{ required: true, message: '二级返佣比例不能为空', trigger: 'blur' }],
  brokerageWithdrawMinPrice: [
    { required: true, message: '用户提现最低金额不能为空', trigger: 'blur' }
  ],
  brokerageWithdrawFeePercent: [{ required: true, message: '提现手续费不能为空', trigger: 'blur' }],
  brokerageFrozenDays: [{ required: true, message: '佣金冻结时间不能为空', trigger: 'blur' }],
  brokerageWithdrawTypes: [
    {
      required: true,
      message: '提现方式不能为空',
      trigger: 'change'
    }
  ]
})

/** 保存交易中心配置 */
async function submitForm() {
  if (formLoading.value) {
    return
  }
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = cloneDeep(unref(formData.value)) as TradeConfigSaveReqVO
    // 金额放大
    data.deliveryExpressFreePrice = yuanToFen(data.deliveryExpressFreePrice)
    data.brokerageWithdrawMinPrice = yuanToFen(data.brokerageWithdrawMinPrice)
    await updateConfig(data)
    message.success(t('common.saveSuccess'))
  } finally {
    formLoading.value = false
  }
}

/** 加载交易中心配置 */
async function loadConfig() {
  formLoading.value = true
  try {
    const data = await getConfig()
    if (data != null) {
      formData.value = data
      // 金额缩小
      formData.value.deliveryExpressFreePrice = fenToYuan(data.deliveryExpressFreePrice)
      formData.value.brokerageWithdrawMinPrice = fenToYuan(data.brokerageWithdrawMinPrice)
    }
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(loadConfig)
</script>

<template>
  <DocAlert title="【交易】交易订单" url="https://doc.iocoder.cn/mall/trade-order/" />
  <DocAlert title="【交易】购物车" url="https://doc.iocoder.cn/mall/trade-cart/" />

  <ContentWrap>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <ElFormItem v-show="false" label="hideId">
        <ElInput v-model="formData.id" />
      </ElFormItem>
      <ElTabs>
        <!-- 售后 -->
        <ElTabPane label="售后">
          <ElFormItem label="退款理由" prop="afterSaleRefundReasons">
            <ElSelect
              v-model="formData.afterSaleRefundReasons"
              allow-create
              filterable
              multiple
              placeholder="请直接输入退款理由"
            >
              <ElOption
                v-for="reason in formData.afterSaleRefundReasons"
                :key="reason"
                :label="reason"
                :value="reason"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="退货理由" prop="afterSaleReturnReasons">
            <ElSelect
              v-model="formData.afterSaleReturnReasons"
              allow-create
              filterable
              multiple
              placeholder="请直接输入退货理由"
            >
              <ElOption
                v-for="reason in formData.afterSaleReturnReasons"
                :key="reason"
                :label="reason"
                :value="reason"
              />
            </ElSelect>
          </ElFormItem>
        </ElTabPane>
        <!-- 配送 -->
        <ElTabPane label="配送">
          <ElFormItem label="启用包邮" prop="deliveryExpressFreeEnabled">
            <ElSwitch v-model="formData.deliveryExpressFreeEnabled" style="user-select: none" />
            <ElText class="w-full" size="small" type="info"> 商城是否启用全场包邮</ElText>
          </ElFormItem>
          <ElFormItem label="满额包邮" prop="deliveryExpressFreePrice">
            <ElInputNumber
              v-model="formData.deliveryExpressFreePrice"
              :min="0"
              :precision="2"
              class="!w-xs"
              placeholder="请输入满额包邮"
            />
            <ElText class="w-full" size="small" type="info">
              商城商品满多少金额即可包邮，单位：元
            </ElText>
          </ElFormItem>
          <ElFormItem label="启用门店自提" prop="deliveryPickUpEnabled">
            <ElSwitch v-model="formData.deliveryPickUpEnabled" style="user-select: none" />
          </ElFormItem>
        </ElTabPane>
        <!-- 分销 -->
        <ElTabPane label="分销">
          <ElFormItem label="分佣启用" prop="brokerageEnabled">
            <ElSwitch v-model="formData.brokerageEnabled" style="user-select: none" />
            <ElText class="w-full" size="small" type="info"> 商城是否开启分销模式</ElText>
          </ElFormItem>
          <ElFormItem label="分佣模式" prop="brokerageEnabledCondition">
            <ElRadioGroup v-model="formData.brokerageEnabledCondition">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_ENABLED_CONDITION)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
            <ElText class="w-full" size="small" type="info">
              人人分销：每个用户都可以成为推广员
            </ElText>
            <ElText class="w-full" size="small" type="info">
              指定分销：仅可在后台手动设置推广员
            </ElText>
          </ElFormItem>
          <ElFormItem label="分销关系绑定" prop="brokerageBindMode">
            <ElRadioGroup v-model="formData.brokerageBindMode">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_BIND_MODE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
            <ElText class="w-full" size="small" type="info">
              首次绑定：只要用户没有推广人，随时都可以绑定推广关系
            </ElText>
            <ElText class="w-full" size="small" type="info">
              注册绑定：只有新用户注册时或首次进入系统时才可以绑定推广关系
            </ElText>
          </ElFormItem>
          <ElFormItem label="分销海报图">
            <ImageUpload
              multiple
              v-model="formData.brokeragePosterUrls"
              height="125px"
              width="75px"
            />
            <ElText class="w-full" size="small" type="info">
              分销海报图片，按上传顺序从左往右依次为<strong>个人分享海报</strong>、<strong>商品推广海报</strong>和<strong
                >拼团推广海报</strong
              >
            </ElText>
          </ElFormItem>
          <ElFormItem label="一级返佣比例" prop="brokerageFirstPercent">
            <ElInputNumber
              v-model="formData.brokerageFirstPercent"
              :max="100"
              :min="0"
              class="!w-xs"
              placeholder="请输入一级返佣比例"
            />
            <ElText class="w-full" size="small" type="info">
              订单交易成功后给推广人返佣的百分比
            </ElText>
          </ElFormItem>
          <ElFormItem label="二级返佣比例" prop="brokerageSecondPercent">
            <ElInputNumber
              v-model="formData.brokerageSecondPercent"
              :max="100"
              :min="0"
              class="!w-xs"
              placeholder="请输入二级返佣比例"
            />
            <ElText class="w-full" size="small" type="info">
              订单交易成功后给推广人的推荐人返佣的百分比
            </ElText>
          </ElFormItem>
          <ElFormItem label="佣金冻结天数" prop="brokerageFrozenDays">
            <ElInputNumber
              v-model="formData.brokerageFrozenDays"
              :min="0"
              class="!w-xs"
              placeholder="请输入佣金冻结天数"
            />
            <ElText class="w-full" size="small" type="info">
              防止用户退款，佣金被提现了，所以需要设置佣金冻结时间，单位：天
            </ElText>
          </ElFormItem>
          <ElFormItem label="提现最低金额" prop="brokerageWithdrawMinPrice">
            <ElInputNumber
              v-model="formData.brokerageWithdrawMinPrice"
              :min="0"
              :precision="2"
              class="!w-xs"
              placeholder="请输入提现最低金额"
            />
            <ElText class="w-full" size="small" type="info">
              用户提现最低金额限制，单位：元
            </ElText>
          </ElFormItem>
          <ElFormItem label="提现手续费" prop="brokerageWithdrawFeePercent">
            <ElInputNumber
              v-model="formData.brokerageWithdrawFeePercent"
              :max="100"
              :min="0"
              class="!w-xs"
              placeholder="请输入提现手续费"
            />
            <ElText class="w-full" size="small" type="info">
              提现手续费百分比，范围 0-100，0 为无提现手续费。例：设置 10，即收取 10% 手续费，提现
              10 元，到账 9 元，1 元手续费
            </ElText>
          </ElFormItem>
          <ElFormItem label="提现方式" prop="brokerageWithdrawTypes">
            <ElCheckboxGroup v-model="formData.brokerageWithdrawTypes">
              <ElCheckbox
                v-for="dict in getIntDictOptions(DICT_TYPE.BROKERAGE_WITHDRAW_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElCheckbox>
            </ElCheckboxGroup>
            <ElText class="w-full" size="small" type="info"> 商城开通提现的付款方式</ElText>
          </ElFormItem>
        </ElTabPane>
      </ElTabs>
      <!-- 保存 -->
      <ElFormItem v-hasPermi="['trade:config:save']">
        <ElButton :loading="formLoading" type="primary" @click="submitForm"> 保存</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
</template>
