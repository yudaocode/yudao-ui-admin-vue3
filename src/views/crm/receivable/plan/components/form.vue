<!-- 回款计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmContractRespVO } from '@/api/crm/contract'
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { CrmReceivablePlanRespVO, CrmReceivablePlanSaveReqVO } from '@/api/crm/receivable/plan'
import type { UserSimpleRespVO } from '@/api/system/user'

import { cloneDeep } from '@/utils'

import { getSimpleContractList } from '@/api/crm/contract'
import { getSimpleCustomerList } from '@/api/crm/customer'
import {
  createReceivablePlan,
  getReceivablePlan,
  updateReceivablePlan
} from '@/api/crm/receivable/plan'
import { getSimpleUserList } from '@/api/system/user'
import { getCurrentUserId } from '@/utils/auth'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}回款计划`)
const formLoading = ref(false)
const formData = ref<Partial<CrmReceivablePlanRespVO>>({})
const formRules = reactive<FormRules>({
  price: [{ required: true, message: '计划回款金额不能为空', trigger: 'blur' }],
  returnTime: [{ required: true, message: '计划回款日期不能为空', trigger: 'blur' }],
  customerId: [{ required: true, message: '客户编号不能为空', trigger: 'change' }],
  contractId: [{ required: true, message: '合同编号不能为空', trigger: 'change' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const customerList = ref<CrmCustomerRespVO[]>([])
const contractList = ref<CrmContractRespVO[]>([])

/**
 * 打开表单
 *
 * @param type 表单类型：create - 新增；update - 修改
 * @param id 回款计划编号，修改时加载详情
 * @param customerId 预填的客户编号
 * @param contractId 预填的合同编号
 */
async function open(id?: number, customerId?: number, contractId?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getReceivablePlan(id)
      formData.value = cloneDeep(data)
      await handleCustomerChange(data.customerId!)
      formData.value.contractId = data?.contractId
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  userOptions.value = await getSimpleUserList()
  customerList.value = await getSimpleCustomerList()
  // 新增时默认负责人为当前用户
  if (!formData.value.id) {
    formData.value.ownerUserId = getCurrentUserId()
  }
  // 预填客户和合同
  if (customerId) {
    formData.value.customerId = customerId
    await handleCustomerChange(customerId)
  }
  if (contractId) {
    formData.value.contractId = contractId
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
    // 提交请求
    const data = formData.value as CrmReceivablePlanSaveReqVO
    if (!formData.value.id) {
      await createReceivablePlan(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateReceivablePlan(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {}
  formRef.value?.resetFields()
}

/** 切换客户：清空合同，再加载该客户的合同列表 */
async function handleCustomerChange(customerId: number) {
  formData.value.contractId = undefined
  contractList.value = []
  if (customerId) {
    const contracts = await getSimpleContractList(customerId)
    // 客户已切换时丢弃旧响应
    if (formData.value.customerId === customerId) {
      contractList.value = contracts
    }
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="还款期数" prop="period">
            <ElInput v-model="formData.period" disabled placeholder="保存时自动生成" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="ownerUserId">
            <ElSelect v-model="formData.ownerUserId" :disabled="!!formData.id" class="w-1/1">
              <ElOption
                v-for="item in userOptions"
                :key="item.id"
                :label="item.nickname"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="客户名称" prop="customerId">
            <ElSelect
              v-model="formData.customerId"
              :disabled="!!formData.id"
              class="w-1/1"
              filterable
              placeholder="请选择客户"
              @change="handleCustomerChange"
            >
              <ElOption
                v-for="item in customerList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="合同名称" prop="contractId">
            <ElSelect
              v-model="formData.contractId"
              :disabled="!!formData.id || !formData.customerId"
              class="w-1/1"
              filterable
              placeholder="请选择合同"
            >
              <ElOption
                v-for="data in contractList"
                :key="data.id"
                :label="data.name"
                :value="data.id!"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="计划回款金额" prop="price">
            <ElInputNumber
              v-model="formData.price"
              :min="0.01"
              :precision="2"
              class="!w-100%"
              controls-position="right"
              placeholder="请输入计划回款金额"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="计划回款日期" prop="returnTime">
            <ElDatePicker
              v-model="formData.returnTime"
              placeholder="选择计划回款日期"
              type="date"
              value-format="x"
              class="!w-100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="提前几天提醒" prop="remindDays">
            <ElInputNumber
              v-model="formData.remindDays"
              class="!w-100%"
              controls-position="right"
              placeholder="请输入提前几天提醒"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="回款方式" prop="returnType">
            <ElSelect v-model="formData.returnType" class="w-1/1" placeholder="请选择回款方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.CRM_RECEIVABLE_RETURN_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" placeholder="请输入备注" type="textarea" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
