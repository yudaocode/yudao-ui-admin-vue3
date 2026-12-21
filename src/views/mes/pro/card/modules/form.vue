<!-- 生产流转卡新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProCardRespVO, MesProCardSaveReqVO } from '@/api/mes/pro/card'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createCard, finishCard, getCard, submitCard, updateCard } from '@/api/mes/pro/card'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import {
  BarcodeBizTypeEnum,
  MesAutoCodeRuleCode,
  MesProCardStatusEnum,
  MesProWorkOrderStatusEnum
} from '@/utils/constants'
import { BarcodeDetail } from '@/views/mes/wm/barcode/components'

import CardProcessList from './process-list.vue'

defineOptions({ name: 'CardForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isFinish = computed(() => formType.value === 'finish')
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value)) // 是否为详情模式（表单只读）
const isHeaderReadonly = computed(() => ['finish', 'detail'].includes(formType.value))
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增流转卡',
    update: '编辑流转卡',
    finish: '完成流转卡',
    detail: '流转卡详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const defaultData: Partial<MesProCardRespVO> = {
  id: undefined,
  code: undefined,
  workOrderId: undefined,
  batchCode: undefined,
  itemId: undefined,
  transferedQuantity: undefined,
  status: undefined,
  remark: undefined
}
const formData = ref<Partial<MesProCardRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '流转卡编码不能为空', trigger: 'blur' }],
  workOrderId: [{ required: true, message: '生产工单不能为空', trigger: 'change' }],
  itemId: [{ required: true, message: '产品不能为空', trigger: 'change' }],
  transferedQuantity: [{ required: true, message: '流转数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改、完成、详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getCard(id)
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

/** 生成流转卡编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.PRO_CARD_CODE)
}

/** 查看条码 */
function handleBarcode() {
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id!,
    BarcodeBizTypeEnum.PROCARD,
    formData.value.code
  )
}

/** 提交表单（新增、编辑模式） */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesProCardSaveReqVO
    if (formType.value === 'create') {
      const res = await createCard(data)
      message.success('新增成功')
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesProCardStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateCard(data)
      message.success('修改成功')
    }
    // 更新快照
    originalFormData.value = JSON.stringify(formData.value)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 提交流转卡：表单修改过则先保存，再提交 */
async function handleSubmit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认提交该流转卡？【提交后将不能修改】')
    formLoading.value = true
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesProCardSaveReqVO
      await updateCard(data)
    }
    // 提交流转卡
    await submitCard(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 完成流转卡 */
async function handleFinish() {
  try {
    await message.confirm('确认完成该流转卡？')
    formLoading.value = true
    await finishCard(formData.value.id!)
    message.success('完成成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } catch {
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="流转卡编码" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入流转卡编码"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="生产工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="产品" prop="itemId">
            <MdItemSelect v-model="formData.itemId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="流转数量" prop="transferedQuantity">
            <el-input-number
              v-model="formData.transferedQuantity"
              :min="0"
              :precision="2"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input
              v-model="formData.batchCode"
              placeholder="请输入批次号"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input
              type="textarea"
              v-model="formData.remark"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 工序记录子表：非新建模式显示 -->
    <template v-if="formData.id">
      <el-divider content-position="center">工序记录</el-divider>
      <CardProcessList :card-id="formData.id" :disabled="!isEditable" />
    </template>
    <template #footer>
      <el-button v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </el-button>
      <el-button
        v-if="isEditable && formData.status === MesProCardStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </el-button>
      <el-button v-if="isFinish" @click="handleFinish" type="success" :disabled="formLoading">
        完 成
      </el-button>
      <el-button
        v-if="formType === 'detail' && formData.id"
        type="primary"
        plain
        @click="handleBarcode"
      >
        查看条码
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
  <!-- 条码详情弹窗（详情模式下展示） -->
  <BarcodeDetail ref="barcodeDetailRef" />
</template>
