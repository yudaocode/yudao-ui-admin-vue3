<!-- 发货通知新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmSalesNoticeRespVO, MesWmSalesNoticeSaveReqVO } from '@/api/mes/wm/sales-notice'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createSalesNotice,
  getSalesNotice,
  submitSalesNotice,
  updateSalesNotice
} from '@/api/mes/wm/sales-notice'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { MesAutoCodeRuleCode, MesWmSalesNoticeStatusEnum } from '@/utils/constants'

import SalesNoticeLineList from './line-list.vue'

defineOptions({ name: 'SalesNoticeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const router = useRouter()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / finish / detail
const isEditable = computed(() => ['create', 'update'].includes(formType.value))
const isFinish = computed(() => formType.value === 'finish') // 是否为执行出库模式
const isDetail = computed(() => ['detail', 'finish'].includes(formType.value))
const isHeaderReadonly = computed(() => ['detail', 'finish'].includes(formType.value))
const dialogTitle = computed(() => {
  const titles: Record<string, string> = {
    create: '新增发货通知单',
    update: '编辑发货通知单',
    finish: '执行出库',
    detail: '发货通知单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmSalesNoticeRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  salesOrderCode: undefined,
  clientId: undefined,
  salesDate: undefined,
  status: undefined,
  recipientName: undefined,
  recipientTelephone: undefined,
  recipientAddress: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmSalesNoticeRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '通知单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '通知单名称不能为空', trigger: 'blur' }],
  clientId: [{ required: true, message: '请选择客户', trigger: 'change' }],
  salesDate: [{ required: true, message: '请选择发货日期', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成通知单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_SALES_NOTICE_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getSalesNotice(id)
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
    const data = formData.value as MesWmSalesNoticeSaveReqVO
    if (formType.value === 'create') {
      const res = await createSalesNotice(data)
      message.success('新增成功')
      // 创建成功后，更新表单数据和状态为编辑模式
      formData.value.id = res
      formData.value.status = MesWmSalesNoticeStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateSalesNotice(data)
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

/** 提交操作：表单修改过则先保存，再提交 */
async function handleSubmit() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('确认提交该发货通知单？【提交后将不能修改】')
    formLoading.value = true
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmSalesNoticeSaveReqVO
      await updateSalesNotice(data)
    }
    // 提交发货通知单
    await submitSalesNotice(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 执行出库：带入发货通知单，打开销售出库新增 */
function handleFinish() {
  dialogVisible.value = false
  router.push({ name: 'MesWmProductSales', query: { noticeId: String(formData.value.id) } })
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="通知单编号" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入通知单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <el-button @click="generateCode" :disabled="isHeaderReadonly"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="通知单名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入通知单名称"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="销售订单编号" prop="salesOrderCode">
            <el-input
              v-model="formData.salesOrderCode"
              placeholder="请输入销售订单编号"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="客户" prop="clientId">
            <MdClientSelect v-model="formData.clientId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="发货日期" prop="salesDate">
            <el-date-picker
              v-model="formData.salesDate"
              type="date"
              value-format="x"
              placeholder="请选择发货日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="收货人" prop="recipientName">
            <el-input
              v-model="formData.recipientName"
              placeholder="请输入收货人"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="联系方式" prop="recipientTelephone">
            <el-input
              v-model="formData.recipientTelephone"
              placeholder="请输入联系方式"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="收货地址" prop="recipientAddress">
            <el-input
              v-model="formData.recipientAddress"
              placeholder="请输入收货地址"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input
              v-model="formData.remark"
              type="textarea"
              placeholder="请输入备注"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 非新建模式展示物料信息 -->
    <template v-if="formData.id">
      <el-divider content-position="center">物料信息</el-divider>
      <SalesNoticeLineList :notice-id="formData.id" :form-type="formType" />
    </template>
    <template #footer>
      <el-button v-if="isEditable" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </el-button>
      <el-button
        v-if="isEditable && formData.status === MesWmSalesNoticeStatusEnum.PREPARE"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </el-button>
      <el-button
        v-if="isFinish && formData.status === MesWmSalesNoticeStatusEnum.APPROVED"
        v-hasPermi="['mes:wm-product-sales:create']"
        @click="handleFinish"
        type="success"
        :disabled="formLoading"
      >
        执行出库
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
