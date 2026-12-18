<!-- 会员配置页 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MemberConfigSaveReqVO } from '@/api/member/config'

import { getConfig, saveConfig } from '@/api/member/config'
import { fenToYuan, yuanToFen } from '@/utils'

defineOptions({ name: 'MemberConfig' })

const { t } = useI18n()
const message = useMessage()

const formLoading = ref(false)
const formData = ref<MemberConfigSaveReqVO & { id?: number }>({
  pointTradeDeductEnable: true,
  pointTradeDeductUnitPrice: 0,
  pointTradeDeductMaxPrice: 0,
  pointTradeGivePoint: 0
})
const formRules = reactive<FormRules>({
  pointTradeDeductMaxPrice: [
    { required: true, message: '积分抵扣最大值不能为空', trigger: 'blur' }
  ],
  pointTradeGivePoint: [{ required: true, message: '1 元赠送多少分不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const computedPointTradeDeductUnitPrice = computed({
  get: () => fenToYuan(formData.value.pointTradeDeductUnitPrice),
  set: (newValue?: number) => {
    formData.value.pointTradeDeductUnitPrice = yuanToFen(newValue ?? 0)
  }
}) // 积分抵扣金额：接口单位是分，表单展示和输入单位是元

/** 加载会员配置 */
async function getConfigInfo() {
  const data = await getConfig()
  if (data === null) {
    return
  }
  formData.value = data
}

/** 保存会员配置 */
async function handleSubmit() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await saveConfig(formData.value)
    message.success(t('common.updateSuccess'))
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getConfigInfo)
</script>

<template>
  <DocAlert title="会员手册（功能开启）" url="https://doc.iocoder.cn/member/build/" />

  <ContentWrap>
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item v-show="false" label="hideId">
        <el-input v-model="formData.id" />
      </el-form-item>

      <el-tabs>
        <el-tab-pane label="积分">
          <el-form-item label="积分抵扣" prop="pointTradeDeductEnable">
            <el-switch v-model="formData.pointTradeDeductEnable" style="user-select: none" />
            <el-text class="w-full" size="small" type="info">下单积分是否抵用订单金额</el-text>
          </el-form-item>
          <el-form-item label="积分抵扣" prop="pointTradeDeductUnitPrice">
            <el-input-number
              v-model="computedPointTradeDeductUnitPrice"
              placeholder="请输入积分抵扣金额"
              :precision="2"
            />
            <el-text class="w-full" size="small" type="info">
              积分抵用比例(1 积分抵多少金额)，单位：元
            </el-text>
          </el-form-item>
          <el-form-item label="积分抵扣最大值" prop="pointTradeDeductMaxPrice">
            <el-input-number
              v-model="formData.pointTradeDeductMaxPrice"
              placeholder="请输入积分抵扣最大值"
            />
            <el-text class="w-full" size="small" type="info">
              单次下单积分使用上限，0 不限制
            </el-text>
          </el-form-item>
          <el-form-item label="1 元赠送多少分" prop="pointTradeGivePoint">
            <el-input-number
              v-model="formData.pointTradeGivePoint"
              placeholder="请输入 1 元赠送多少积分"
            />
            <el-text class="w-full" size="small" type="info">
              下单支付金额按比例赠送积分（实际支付 1 元赠送多少积分）
            </el-text>
          </el-form-item>
        </el-tab-pane>
      </el-tabs>

      <el-form-item>
        <el-button v-hasPermi="['member:config:save']" type="primary" @click="handleSubmit">
          保存
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>
</template>
