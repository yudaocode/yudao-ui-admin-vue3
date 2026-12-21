<!-- 回款新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmContractRespVO } from '@/api/crm/contract'
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { CrmReceivableRespVO, CrmReceivableSaveReqVO } from '@/api/crm/receivable'
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleContractList } from '@/api/crm/contract'
import { getSimpleCustomerList } from '@/api/crm/customer'
import { createReceivable, getReceivable, updateReceivable } from '@/api/crm/receivable'
import { getSimpleReceivablePlanList } from '@/api/crm/receivable/plan'
import { getSimpleUserList } from '@/api/system/user'
import { getCurrentUserId } from '@/utils/auth'
import { CrmAuditStatusEnum, DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}回款`)
const formLoading = ref(false)
const formData = ref<Partial<CrmReceivableRespVO>>({})
const formRules = reactive<FormRules>({
  customerId: [{ required: true, message: '客户不能为空', trigger: 'change' }],
  contractId: [{ required: true, message: '合同不能为空', trigger: 'change' }],
  returnTime: [{ required: true, message: '回款日期不能为空', trigger: 'blur' }],
  price: [{ required: true, message: '回款金额不能为空', trigger: 'blur' }],
  ownerUserId: [{ required: true, message: '负责人不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const customerList = ref<CrmCustomerRespVO[]>([])
const contractList = ref<CrmContractRespVO[]>([])
const receivablePlanList = ref<CrmReceivablePlanRespVO[]>([])

/**
 * 打开表单
 *
 * @param type 表单类型：create - 新增；update - 修改
 * @param id 回款编号，修改时加载详情
 * @param receivablePlan 预填的客户、合同或回款计划
 */
async function open(id?: number, receivablePlan?: Partial<CrmReceivablePlanRespVO>) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = (await getReceivable(id)) as CrmReceivableRespVO
      if (data.auditStatus !== CrmAuditStatusEnum.DRAFT) {
        message.warning('仅草稿状态的回款可以编辑')
        dialogVisible.value = false
        return
      }
      formData.value = data
      contractList.value = await getSimpleContractList(data.customerId!)
      if (data.planId && checkPermi(['crm:receivable-plan:query'])) {
        receivablePlanList.value = await getSimpleReceivablePlanList(
          data.customerId!,
          data.contractId
        )
      }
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
  // 新增时预填客户、合同和回款计划
  if (!id && receivablePlan) {
    formData.value.customerId = receivablePlan.customerId
    await handleCustomerChange(receivablePlan.customerId)
    formData.value.contractId = receivablePlan.contractId
    if (receivablePlan.contractId) {
      await handleContractChange(receivablePlan.contractId)
    }
    if (receivablePlan.id) {
      formData.value.planId = receivablePlan.id
      formData.value.price = receivablePlan.price
      formData.value.returnType = receivablePlan.returnType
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
    // 提交请求
    const data = formData.value as CrmReceivableSaveReqVO
    if (!formData.value.id) {
      await createReceivable(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateReceivable(data)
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
  contractList.value = []
  receivablePlanList.value = []
  formRef.value?.resetFields()
}

/** 切换客户：清空旧客户关联的回款数据，再加载合同列表 */
async function handleCustomerChange(customerId?: number) {
  formData.value.contractId = undefined
  formData.value.planId = undefined
  formData.value.price = undefined
  formData.value.returnTime = undefined
  formData.value.returnType = undefined
  contractList.value = []
  receivablePlanList.value = []
  if (customerId) {
    contractList.value = await getSimpleContractList(customerId)
  }
}

/** 切换合同：加载回款计划，并按合同未回款金额预填 */
async function handleContractChange(contractId?: number) {
  formData.value.planId = undefined
  if (contractId) {
    receivablePlanList.value = []
    receivablePlanList.value = await getSimpleReceivablePlanList(
      formData.value.customerId!,
      contractId
    )
    const contract = contractList.value.find((item) => item.id === contractId)
    if (contract) {
      formData.value.price = (contract.totalPrice ?? 0) - (contract.totalReceivablePrice ?? 0)
    }
  }
}

/** 切换回款计划：按计划预填金额和回款方式 */
function handleReceivablePlanChange(planId: number) {
  if (!planId) {
    return
  }
  const receivablePlan = receivablePlanList.value.find((item) => item.id === planId)
  if (!receivablePlan) {
    return
  }
  formData.value.price = receivablePlan.price
  formData.value.returnType = receivablePlan.returnType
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
      label-width="100px"
    >
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="回款编号" prop="no">
            <ElInput v-model="formData.no" disabled placeholder="保存时自动生成" />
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
              @change="handleContractChange"
            >
              <ElOption
                v-for="data in contractList"
                :key="data.id"
                :disabled="data.auditStatus !== CrmAuditStatusEnum.APPROVE"
                :label="data.name"
                :value="data.id!"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="回款期数" prop="planId">
            <ElSelect
              v-model="formData.planId"
              :disabled="!!formData.id || !formData.contractId"
              class="!w-1/1"
              placeholder="请选择回款期数"
              @change="handleReceivablePlanChange"
            >
              <ElOption
                v-for="data in receivablePlanList"
                :key="data.id"
                :disabled="!!data.receivableId"
                :label="'第 ' + data.period + ' 期'"
                :value="data.id!"
              />
            </ElSelect>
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
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="回款金额" prop="price">
            <ElInputNumber
              v-model="formData.price"
              :min="0.01"
              :precision="2"
              class="!w-100%"
              controls-position="right"
              placeholder="请输入回款金额"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="回款日期" prop="returnTime">
            <ElDatePicker
              v-model="formData.returnTime"
              placeholder="选择回款日期"
              type="date"
              value-format="x"
              class="!w-100%"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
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
