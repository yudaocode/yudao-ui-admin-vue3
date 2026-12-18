<!-- 客户限制配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmCustomerLimitConfigSaveReqVO } from '@/api/crm/customer/limit-config'
import type { UserSimpleRespVO } from '@/api/system/user'

import { LimitConfType } from '@/utils/constants'
import {
  createCustomerLimitConfig,
  getCustomerLimitConfig,
  updateCustomerLimitConfig
} from '@/api/crm/customer/limit-config'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { defaultProps, handleTree } from '@/utils/tree'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}客户限制配置`)
const formLoading = ref(false)
const defaultData: Partial<CrmCustomerLimitConfigSaveReqVO> = {
  id: undefined,
  type: LimitConfType.CUSTOMER_LOCK_LIMIT, // 给个默认值，避免 IDE 报错
  userIds: undefined,
  deptIds: undefined,
  maxCount: undefined,
  dealCountEnabled: false
}
const formData = ref<Partial<CrmCustomerLimitConfigSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '规则类型不能为空', trigger: 'change' }],
  maxCount: [{ required: true, message: '数量上限不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const deptTree = ref()
const userOptions = ref<UserSimpleRespVO[]>([])

/** 打开表单 */
async function open(limitConfType: LimitConfType, id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getCustomerLimitConfig(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else {
    formData.value.type = limitConfType
  }
  // 获得部门树
  deptTree.value = handleTree(await getSimpleDeptList())
  // 获得用户
  userOptions.value = await getSimpleUserList()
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
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as CrmCustomerLimitConfigSaveReqVO
    if (!formData.value.id) {
      await createCustomerLimitConfig(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateCustomerLimitConfig(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="200px"
      v-loading="formLoading"
    >
      <el-form-item label="规则适用人群" prop="userIds">
        <el-select multiple filterable v-model="formData.userIds">
          <el-option
            v-for="item in userOptions"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="规则适用部门" prop="deptIds">
        <el-tree-select
          v-model="formData.deptIds"
          :data="deptTree"
          :props="defaultProps"
          multiple
          filterable
          check-strictly
          node-key="id"
          placeholder="请选择规则适用部门"
        />
      </el-form-item>
      <el-form-item
        :label="
          formData.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT
            ? '拥有客户数上限'
            : '锁定客户数上限'
        "
        prop="maxCount"
      >
        <el-input-number v-model="formData.maxCount" placeholder="请输入数量上限" />
      </el-form-item>
      <el-form-item
        label="成交客户是否占用拥有客户数"
        v-if="formData.type === LimitConfType.CUSTOMER_QUANTITY_LIMIT"
        prop="dealCountEnabled"
      >
        <el-switch v-model="formData.dealCountEnabled" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
