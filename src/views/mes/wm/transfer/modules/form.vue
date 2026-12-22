<!-- 转移单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmTransferRespVO, MesWmTransferSaveReqVO } from '@/api/mes/wm/transfer'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  confirmTransfer,
  createTransfer,
  finishTransfer,
  getTransfer,
  stockTransfer,
  submitTransfer,
  updateTransfer
} from '@/api/mes/wm/transfer'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmTransferStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import TransferLineList from './line-list.vue'

defineOptions({ name: 'TransferForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / confirm / stock / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isConfirm = computed(() => formType.value === 'confirm') // 是否为到货确认模式
const isStock = computed(() => formType.value === 'stock') // 是否为上架模式
const isFinish = computed(() => formType.value === 'finish') // 是否为执行转移模式
const isDetail = computed(() => ['detail', 'confirm', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(
  () => ['stock', 'confirm', 'finish', 'detail'].includes(formType.value) // 表头是否只读
)
const isOuterType = computed(() => !!formData.value.type && Number(formData.value.type) === 2)
const showDeliveryFields = computed(() => isOuterType.value && !!formData.value.deliveryFlag)
const dialogTitle = computed(() => {
  const titles = {
    create: '新增转移单',
    update: '编辑转移单',
    confirm: '到货确认',
    stock: '执行上架',
    finish: '执行转移',
    detail: '转移单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmTransferRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  type: undefined,
  deliveryFlag: false,
  recipientName: undefined,
  recipientTelephone: undefined,
  destinationAddress: undefined,
  carrier: undefined,
  shippingNumber: undefined,
  confirmFlag: false,
  transferDate: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmTransferRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '转移单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '转移单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '转移单类型不能为空', trigger: 'change' }],
  transferDate: [{ required: true, message: '转移日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成转移单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.TRANSFER_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/确认/上架/完成/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getTransfer(id)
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

/** 提交表单（create/update 模式，保存） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmTransferSaveReqVO
    if (formType.value === 'create') {
      const id = await createTransfer(data)
      message.success(t('common.createSuccess'))
      formData.value.id = id
      formData.value.status = MesWmTransferStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateTransfer(data)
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
    await message.confirm('确认提交该转移单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmTransferSaveReqVO
      await updateTransfer(data)
    }
    // 提交转移单
    await submitTransfer(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 到货确认 */
async function handleConfirm() {
  try {
    await message.confirm('确认到货后，将进入待上架状态，是否继续？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await confirmTransfer(formData.value.id!)
    message.success('确认成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行上架 */
async function handleStock() {
  try {
    await message.confirm('确认执行上架？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await stockTransfer(formData.value.id!)
    message.success('上架成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行转移 */
async function handleFinish() {
  try {
    await message.confirm('确认执行调拨？执行后将更新库存。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishTransfer(formData.value.id!)
    message.success('执行成功')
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1100px">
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
          <ElFormItem label="转移单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入转移单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly">生成</ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="转移单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入转移单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="转移单类型" prop="type">
            <ElSelect
              v-model="formData.type"
              placeholder="请选择转移单类型"
              class="!w-full"
              :disabled="isHeaderReadonly"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_TRANSFER_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="转移日期" prop="transferDate">
            <ElDatePicker
              v-model="formData.transferDate"
              type="date"
              value-format="x"
              placeholder="请选择转移日期"
              class="!w-full"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isOuterType" :span="8">
          <ElFormItem label="是否配送" prop="deliveryFlag">
            <ElSwitch v-model="formData.deliveryFlag" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isOuterType" :span="8">
          <ElFormItem label="是否确认" prop="confirmFlag">
            <ElSwitch :model-value="formData.confirmFlag" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="showDeliveryFields" :span="8">
          <ElFormItem label="收货人" prop="recipientName">
            <ElInput
              v-model="formData.recipientName"
              placeholder="请输入收货人"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="showDeliveryFields" :span="8">
          <ElFormItem label="联系电话" prop="recipientTelephone">
            <ElInput
              v-model="formData.recipientTelephone"
              placeholder="请输入联系电话"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="showDeliveryFields" :span="8">
          <ElFormItem label="承运商" prop="carrier">
            <ElInput
              v-model="formData.carrier"
              placeholder="请输入承运商"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="showDeliveryFields" :span="8">
          <ElFormItem label="运输单号" prop="shippingNumber">
            <ElInput
              v-model="formData.shippingNumber"
              placeholder="请输入运输单号"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="showDeliveryFields" :span="16">
          <ElFormItem label="目的地" prop="destinationAddress">
            <ElInput
              v-model="formData.destinationAddress"
              placeholder="请输入目的地"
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

    <!-- 非新建模式展示行项目信息（调拨物料） -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <TransferLineList :transfer-id="formData.id" :form-type="formType" />
    </template>

    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmTransferStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isConfirm" @click="handleConfirm" type="success" :disabled="formLoading">
        到货确认
      </ElButton>
      <ElButton v-if="isStock" @click="handleStock" type="primary" :disabled="formLoading">
        执行上架
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        执行转移
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
