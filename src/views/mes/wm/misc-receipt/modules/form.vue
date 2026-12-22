<!-- 杂项入库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmMiscReceiptRespVO, MesWmMiscReceiptSaveReqVO } from '@/api/mes/wm/misc-receipt'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createMiscReceipt,
  finishMiscReceipt,
  getMiscReceipt,
  submitMiscReceipt,
  updateMiscReceipt
} from '@/api/mes/wm/misc-receipt'
import { DICT_TYPE, MesAutoCodeRuleCode, MesWmMiscReceiptStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import MiscReceiptLineList from './line-list.vue'

defineOptions({ name: 'MiscReceiptForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // create / update / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isFinish = computed(() => formType.value === 'finish')
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['detail', 'finish'].includes(formType.value))
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增杂项入库单',
    update: '编辑杂项入库单',
    finish: '执行入库',
    detail: '杂项入库单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmMiscReceiptRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  status: undefined,
  sourceDocType: undefined,
  sourceDocId: undefined,
  sourceDocCode: undefined,
  receiptDate: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmMiscReceiptRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '入库单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '入库单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '杂项类型不能为空', trigger: 'change' }],
  receiptDate: [{ required: true, message: '入库日期不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成入库单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_MISC_RECEIPT_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getMiscReceipt(id)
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

/** 保存表单（create/update 模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesWmMiscReceiptSaveReqVO
    if (formType.value === 'create') {
      const res = await createMiscReceipt(data)
      message.success(t('common.createSuccess'))
      formData.value.id = res
      formData.value.status = MesWmMiscReceiptStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateMiscReceipt(data)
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
    await message.confirm('确认提交该杂项入库单？【提交后将不能修改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmMiscReceiptSaveReqVO
      await updateMiscReceipt(data)
    }
    // 提交入库单
    await submitMiscReceipt(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 执行入库 */
async function handleFinish() {
  try {
    await message.confirm('确认执行入库？执行后将更新库存台账。')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await finishMiscReceipt(formData.value.id!)
    message.success('入库成功')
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
          <ElFormItem label="杂项类型" prop="type">
            <ElSelect
              v-model="formData.type"
              placeholder="请选择杂项类型"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_WM_MISC_RECEIPT_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="来源单据类型" prop="sourceDocType">
            <ElInput
              v-model="formData.sourceDocType"
              placeholder="请输入来源单据类型"
              :disabled="isHeaderReadonly"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来源单据编码" prop="sourceDocCode">
            <ElInput
              v-model="formData.sourceDocCode"
              placeholder="请输入来源单据编码"
              :disabled="isHeaderReadonly"
            />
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
      <MiscReceiptLineList :receipt-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <ElButton v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </ElButton>
      <ElButton
        v-if="isEditable && formData.status === MesWmMiscReceiptStatusEnum.PREPARE"
        v-hasPermi="['mes:wm:misc-receipt:submit']"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </ElButton>
      <ElButton v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        执行入库
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
