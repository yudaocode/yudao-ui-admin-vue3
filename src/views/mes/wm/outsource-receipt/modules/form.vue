<!-- 外协入库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceReceiptRespVO,
  MesWmOutsourceReceiptSaveReqVO
} from '@/api/mes/wm/outsource-receipt'
import type { MesProWorkOrderRespVO } from '@/api/mes/pro/work-order'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createOutsourceReceipt,
  finishOutsourceReceipt,
  getOutsourceReceipt,
  stockOutsourceReceipt,
  submitOutsourceReceipt,
  updateOutsourceReceipt
} from '@/api/mes/wm/outsource-receipt'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import {
  MesProWorkOrderStatusEnum,
  MesProWorkOrderTypeEnum,
  MesWmOutsourceReceiptStatusEnum
} from '@/utils/constants'

import OutsourceReceiptLineList from './line-list.vue'

defineOptions({ name: 'OutsourceReceiptForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / stock / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isStock = computed(() => formType.value === 'stock') // 是否为上架模式
const isFinish = computed(() => formType.value === 'finish') // 是否为完成入库模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['stock', 'detail', 'finish'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增外协入库单',
    update: '编辑外协入库单',
    stock: '执行上架',
    finish: '完成入库',
    detail: '外协入库单详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesWmOutsourceReceiptRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  vendorId: undefined,
  workOrderId: undefined,
  receiptDate: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmOutsourceReceiptRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '入库单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '入库单名称不能为空', trigger: 'blur' }],
  workOrderId: [{ required: true, message: '请选择外协工单', trigger: 'change' }],
  vendorId: [{ required: true, message: '供应商不能为空', trigger: 'change' }],
  receiptDate: [{ required: true, message: '入库日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成入库单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode('WM_OUTSOURCE_RECEIPT_CODE')
}

/** 工单选中回调 —— 自动回填供应商 */
function handleWorkOrderChange(workOrder: MesProWorkOrderRespVO | undefined) {
  formData.value.vendorId = workOrder?.vendorId ?? undefined
}

/** 打开弹窗 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/上架/完成/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getOutsourceReceipt(id)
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
    const data = formData.value as MesWmOutsourceReceiptSaveReqVO
    if (formType.value === 'create') {
      const res = await createOutsourceReceipt(data)
      message.success(t('common.createSuccess'))
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmOutsourceReceiptStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateOutsourceReceipt(data)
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
    await message.confirm('确认提交该外协入库单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmOutsourceReceiptSaveReqVO
      await updateOutsourceReceipt(data)
    }
    // 2. 提交入库单
    await submitOutsourceReceipt(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    // 发送操作成功的事件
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
    await stockOutsourceReceipt(formData.value.id!)
    message.success('上架成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成入库 */
async function handleFinish() {
  try {
    await message.confirm('确认完成入库？完成后将更新库存台账。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishOutsourceReceipt(formData.value.id!)
    message.success('入库成功')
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
  <Dialog :title="title" v-model="dialogVisible" width="960px">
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
          <ElFormItem label="入库单编号" prop="code">
            <ElInput
              v-model="formData.code"
              placeholder="请输入入库单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <ElButton @click="generateCode" :disabled="isHeaderReadonly"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库单名称" prop="name">
            <ElInput
              v-model="formData.name"
              placeholder="请输入入库单名称"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="外协工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :type="MesProWorkOrderTypeEnum.OUTSOURCE"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              :disabled="isHeaderReadonly"
              @change="handleWorkOrderChange"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="供应商" prop="vendorId">
            <MdVendorSelect v-model="formData.vendorId" :disabled="isHeaderReadonly" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="入库日期" prop="receiptDate">
            <ElDatePicker
              v-model="formData.receiptDate"
              type="date"
              value-format="x"
              placeholder="请选择入库日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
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
    <!-- 非新建模式展示行项目信息（入库物料） -->
    <template v-if="formData.id">
      <ElDivider content-position="center">物料信息</ElDivider>
      <OutsourceReceiptLineList :receipt-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmOutsourceReceiptStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isStock" @click="handleStock" type="primary" :disabled="formLoading">
        执行上架
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        完成入库
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
