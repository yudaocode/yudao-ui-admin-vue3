<!-- 供应商退货新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmReturnVendorRespVO,
  MesWmReturnVendorSaveReqVO
} from '@/api/mes/wm/return-vendor'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  checkReturnVendorQuantity,
  createReturnVendor,
  finishReturnVendor,
  getReturnVendor,
  stockReturnVendor,
  submitReturnVendor,
  updateReturnVendor
} from '@/api/mes/wm/return-vendor'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { MesAutoCodeRuleCode, MesWmReturnVendorStatusEnum } from '@/utils/constants'

import ReturnVendorLineList from './line-list.vue'

defineOptions({ name: 'ReturnVendorForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / stock / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isStock = computed(() => formType.value === 'stock') // 是否为拣货模式
const isFinish = computed(() => formType.value === 'finish') // 是否为完成退货模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['stock', 'detail', 'finish'].includes(formType.value))
const dialogTitle = computed(() => {
  const titles = {
    create: '新增供应商退货单',
    update: '编辑供应商退货单',
    stock: '执行拣货',
    finish: '完成退货',
    detail: '供应商退货单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmReturnVendorRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  purchaseOrderCode: undefined,
  vendorId: undefined,
  returnDate: undefined,
  returnReason: undefined,
  transportCode: undefined,
  transportTelephone: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmReturnVendorRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '退货单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '退货单名称不能为空', trigger: 'blur' }],
  vendorId: [{ required: true, message: '供应商不能为空', trigger: 'change' }],
  returnDate: [{ required: true, message: '退货日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成退货单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_RETURN_VENDOR_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/拣货/完成/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getReturnVendor(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 提交表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmReturnVendorSaveReqVO
    if (formType.value === 'create') {
      const res = await createReturnVendor(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmReturnVendorStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateReturnVendor(data)
      message.success(t('common.updateSuccess'))
    }
    // 更新快照
    originalFormData.value = JSON.stringify(formData.value)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 提交操作：表单修改过则先保存，再提交 */
async function handleSubmit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认提交该退货单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmReturnVendorSaveReqVO
      await updateReturnVendor(data)
    }
    // 提交退货单
    await submitReturnVendor(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行拣货 */
async function handleStock() {
  try {
    formLoading.value = true
    // 校验退货数量与拣货数量是否一致
    const quantityMatch = await checkReturnVendorQuantity(formData.value.id!)
    if (!quantityMatch) {
      try {
        await message.confirm('退货数量与拣货数量不一致，确认执行拣货？')
      } catch {
        return
      }
    }
    await stockReturnVendor(formData.value.id!)
    message.success('拣货成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成退货 */
async function handleFinish() {
  try {
    await message.confirm('确认完成该退货单并执行退货？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishReturnVendor(formData.value.id!)
    message.success('完成成功')
    dialogVisible.value = false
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="退货单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入退货单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="退货单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入退货单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="采购订单号" prop="purchaseOrderCode">
            <ElInput
              v-model="formData.purchaseOrderCode"
              placeholder="请输入采购订单号"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="供应商" prop="vendorId">
            <MdVendorSelect v-model="formData.vendorId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="退货日期" prop="returnDate">
            <ElDatePicker
              v-model="formData.returnDate"
              type="datetime"
              value-format="x"
              placeholder="选择退货日期"
              :disabled="isHeaderReadonly"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="退货原因" prop="returnReason">
            <ElInput
              v-model="formData.returnReason"
              type="textarea"
              placeholder="请输入退货原因"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="运单号" prop="transportCode">
            <ElInput
              v-model="formData.transportCode"
              placeholder="请输入运单号"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="联系电话" prop="transportTelephone">
            <ElInput
              v-model="formData.transportTelephone"
              placeholder="请输入联系电话"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <!-- 非新建模式展示行项目信息（退货物料） -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <ReturnVendorLineList
        :return-id="formData.id"
        :form-type="formType"
        :vendor-id="formData.vendorId"
      />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmReturnVendorStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isStock" @click="handleStock" type="primary" :disabled="formLoading">
        执行拣货
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        完成退货
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
