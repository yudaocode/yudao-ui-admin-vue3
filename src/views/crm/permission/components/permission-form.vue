<!-- 团队成员表单弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { CrmPermissionSaveReqVO, CrmPermissionUpdateReqVO } from '@/api/crm/permission'
import type { UserSimpleRespVO } from '@/api/system/user'

import { createPermission, updatePermission } from '@/api/crm/permission'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, BizTypeEnum, PermissionLevelEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'CrmPermissionForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}团队成员`)
const formLoading = ref(false)
const formData = ref<CrmPermissionSaveReqVO & CrmPermissionUpdateReqVO>(
  {} as CrmPermissionSaveReqVO & CrmPermissionUpdateReqVO
)
const formRules = reactive<FormRules>({
  userId: [{ required: true, message: '人员不能为空', trigger: 'change' }],
  level: [{ required: true, message: '权限级别不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const userOptions = ref<UserSimpleRespVO[]>([])

/** 打开表单 */
async function open(type: 'create' | 'update', bizType: number, bizId: number, ids?: number[]) {
  dialogVisible.value = true
  formType.value = type
  resetForm(bizType, bizId)
  // 编辑时写入待修改的权限编号
  if (ids) {
    formData.value.ids = ids
  }
}

/** 打开表单，编辑单个团队成员的权限级别 */
async function openUpdateLevel(
  type: 'create' | 'update',
  bizType: number,
  bizId: number,
  id: number,
  level: number
) {
  dialogVisible.value = true
  formType.value = type
  resetForm(bizType, bizId)
  // 写入当前权限级别和权限编号
  formData.value.level = level
  formData.value.ids = [id]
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
    const data = formData.value
    if (formType.value === 'create') {
      await createPermission(unref(data))
      message.success(t('common.createSuccess'))
    } else {
      await updatePermission(unref(data))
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
function resetForm(bizType: number, bizId: number) {
  formRef.value?.resetFields()
  formData.value = {} as CrmPermissionSaveReqVO & CrmPermissionUpdateReqVO
  formData.value = { ...formData.value, bizType, bizId }
}

/** 初始化 */
onMounted(async () => {
  // 加载人员选项
  userOptions.value = await getSimpleUserList()
})

defineExpose({ open, openUpdateLevel })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="30%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem v-if="formType === 'create'" label="选择人员" prop="userId">
        <ElSelect v-model="formData.userId">
          <ElOption
            v-for="item in userOptions"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="权限级别" prop="level">
        <ElRadioGroup v-model="formData.level">
          <template
            v-for="dict in getIntDictOptions(DICT_TYPE.CRM_PERMISSION_LEVEL)"
            :key="dict.value"
          >
            <ElRadio v-if="dict.value != PermissionLevelEnum.OWNER" :value="dict.value">
              {{ dict.label }}
            </ElRadio>
          </template>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem
        v-if="formType === 'create' && formData.bizType === BizTypeEnum.CRM_CUSTOMER"
        label="同时添加至"
      >
        <ElCheckboxGroup v-model="formData.toBizTypes">
          <ElCheckbox :value="BizTypeEnum.CRM_CONTACT">联系人</ElCheckbox>
          <ElCheckbox :value="BizTypeEnum.CRM_BUSINESS">商机</ElCheckbox>
          <ElCheckbox :value="BizTypeEnum.CRM_CONTRACT">合同</ElCheckbox>
        </ElCheckboxGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
