<!-- 转移数据的表单弹窗，目前主要用于 CRM 客户、商机等详情界面 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmCustomerTransferReqVO } from '@/api/crm/customer'
import type { UserSimpleRespVO } from '@/api/system/user'

import { transferBusiness } from '@/api/crm/business'
import { transferClue } from '@/api/crm/clue'
import { transferContact } from '@/api/crm/contact'
import { transferContract } from '@/api/crm/contract'
import { transferCustomer } from '@/api/crm/customer'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, BizTypeEnum, PermissionLevelEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'CrmTransferForm' })

const props = defineProps<{
  bizType: number // 业务类型，参见 BizTypeEnum
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => {
  switch (props.bizType) {
    case BizTypeEnum.CRM_CLUE:
      return '线索转移'
    case BizTypeEnum.CRM_CUSTOMER:
      return '客户转移'
    case BizTypeEnum.CRM_CONTACT:
      return '联系人转移'
    case BizTypeEnum.CRM_BUSINESS:
      return '商机转移'
    case BizTypeEnum.CRM_CONTRACT:
      return '合同转移'
    default:
      return '转移'
  }
})
const formLoading = ref(false)
const formData = ref<CrmCustomerTransferReqVO>({} as CrmCustomerTransferReqVO)
const formRules = reactive<FormRules>({
  newOwnerUserId: [{ required: true, message: '新负责人不能为空', trigger: 'blur' }],
  oldOwnerPermissionLevel: [
    { required: true, message: '老负责人加入团队后的权限级别不能为空', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])
const oldOwnerHandler = ref(false) // 老负责人的处理方式：false 移除；true 加入团队

/** 打开表单 */
async function open(bizId: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.id = bizId
}

/** 切换老负责人的处理方式 */
function handleOwnerChange(val: boolean) {
  if (!val) {
    // 移除的话提交不带 oldOwnerPermissionLevel 参数
    formData.value.oldOwnerPermissionLevel = undefined
  }
}

/** 提交表单 */
async function submitForm() {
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
    const data = formData.value
    await transfer(unref(data))
    message.success(title.value + '成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 按业务类型调用对应的转移接口 */
async function transfer(data: CrmCustomerTransferReqVO) {
  switch (props.bizType) {
    case BizTypeEnum.CRM_CLUE:
      return await transferClue(data)
    case BizTypeEnum.CRM_CUSTOMER:
      return await transferCustomer(data)
    case BizTypeEnum.CRM_CONTACT:
      return await transferContact(data)
    case BizTypeEnum.CRM_BUSINESS:
      return await transferBusiness(data)
    case BizTypeEnum.CRM_CONTRACT:
      return await transferContract(data)
    default:
      message.error('【转移失败】没有转移接口')
      throw new Error('【转移失败】没有转移接口')
  }
}

/** 重置表单 */
function resetForm() {
  formRef.value?.resetFields()
  formData.value = {} as CrmCustomerTransferReqVO
}

/** 初始化 */
onMounted(async () => {
  // 加载负责人选项
  userOptions.value = await getSimpleUserList()
})

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="30%">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-form-item label="选择新负责人" prop="newOwnerUserId">
        <el-select v-model="formData.newOwnerUserId">
          <el-option
            v-for="item in userOptions"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="老负责人">
        <el-radio-group v-model="oldOwnerHandler" @change="handleOwnerChange">
          <el-radio :value="false" size="large">移除</el-radio>
          <el-radio :value="true" size="large">加入团队</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="oldOwnerHandler" label="老负责人权限级别" prop="oldOwnerPermissionLevel">
        <el-radio-group v-model="formData.oldOwnerPermissionLevel">
          <template
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_PERMISSION_LEVEL)"
            :key="dict.value"
          >
            <el-radio v-if="dict.value != PermissionLevelEnum.OWNER" :value="dict.value">
              {{ dict.label }}
            </el-radio>
          </template>
        </el-radio-group>
      </el-form-item>
      <el-form-item v-if="bizType === BizTypeEnum.CRM_CUSTOMER" label="同时转移">
        <el-checkbox-group v-model="formData.toBizTypes">
          <el-checkbox :value="BizTypeEnum.CRM_CONTACT">联系人</el-checkbox>
          <el-checkbox :value="BizTypeEnum.CRM_BUSINESS">商机</el-checkbox>
          <el-checkbox :value="BizTypeEnum.CRM_CONTRACT">合同</el-checkbox>
        </el-checkbox-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
