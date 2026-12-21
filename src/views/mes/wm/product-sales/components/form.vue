<!-- 销售出库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesWmSalesNoticeRespVO } from '@/api/mes/wm/sales-notice'
import type {
  MesWmProductSalesRespVO,
  MesWmProductSalesSaveReqVO,
  MesWmProductSalesShippingReqVO
} from '@/api/mes/wm/product-sales'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  checkProductSalesQuantity,
  createProductSales,
  finishProductSales,
  getProductSales,
  shippingProductSales,
  stockProductSales,
  submitProductSales,
  updateProductSales
} from '@/api/mes/wm/product-sales'
import { getSalesNotice } from '@/api/mes/wm/sales-notice'
import {
  MesAutoCodeRuleCode,
  MesWmProductSalesStatusEnum,
  MesWmSalesNoticeStatusEnum
} from '@/utils/constants'
import { MdClientSelect } from '@/views/mes/md/client/components'
import { WmSalesNoticeSelect } from '@/views/mes/wm/sales-notice/components'

import ProductSalesLineList from './line-list.vue'

defineOptions({ name: 'ProductSalesForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref<string>('create') // 表单的类型：create / update / stock / shipping / finish / detail
const isUpdate = computed(() => ['create', 'update'].includes(formType.value))
const isPick = computed(() => formType.value === 'stock') // 是否为拣货模式
const isShipping = computed(() => formType.value === 'shipping') // 是否为填写运单模式
const isFinish = computed(() => formType.value === 'finish') // 是否为执行出库模式
const isDetail = computed(() => formType.value === 'detail')
const isHeaderReadonly = computed(() =>
  ['stock', 'shipping', 'finish', 'detail'].includes(formType.value)
)
const dialogTitle = computed(() => {
  const titles = {
    create: '新增销售出库单',
    update: '编辑销售出库单',
    stock: '执行拣货',
    shipping: '填写运单',
    finish: '执行出库',
    detail: '销售出库单详情'
  }
  return titles[formType.value] || formType.value
})
const defaultData: Partial<MesWmProductSalesRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  clientId: undefined,
  noticeId: undefined,
  salesOrderCode: undefined,
  salesDate: undefined,
  contactName: undefined,
  contactTelephone: undefined,
  contactAddress: undefined,
  carrier: undefined,
  shippingNumber: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmProductSalesRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '出库单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '出库单名称不能为空', trigger: 'blur' }],
  salesDate: [{ required: true, message: '出库日期不能为空', trigger: 'change' }],
  clientId: [{ required: true, message: '客户不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成出库单编号 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.WM_PRODUCT_SALES_CODE)
}

/** 发货通知单选中后，自动填充 salesOrderCode、客户、收货人信息 */
function handleNoticeChange(notice: MesWmSalesNoticeRespVO | undefined) {
  if (!notice) {
    return
  }
  formData.value.salesOrderCode = notice.salesOrderCode
  formData.value.clientId = notice.clientId
  formData.value.contactName = notice.recipientName
  formData.value.contactTelephone = notice.recipientTelephone
  formData.value.contactAddress = notice.recipientAddress
}

/** 打开表单 */
async function open(type: string, id?: number, noticeId?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改/拣货/详情时，加载数据
  if (id) {
    formLoading.value = true
    try {
      const data = await getProductSales(id)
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
  } else if (noticeId) {
    // 从发货通知执行出库时，回填通知单信息
    formLoading.value = true
    try {
      const notice = await getSalesNotice(noticeId)
      if (!notice) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      if (notice.status !== MesWmSalesNoticeStatusEnum.APPROVED) {
        message.warning('发货通知单不是待出库状态，无法执行出库')
        dialogVisible.value = false
        return
      }
      formData.value.noticeId = notice.id
      handleNoticeChange(notice)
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
    const data = formData.value as MesWmProductSalesSaveReqVO
    if (formType.value === 'create') {
      const res = await createProductSales(data)
      message.success('新增成功')
      formData.value.id = res
      formData.value.status = MesWmProductSalesStatusEnum.PREPARE
      formType.value = 'update'
    } else {
      await updateProductSales(data)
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
    await message.confirm('确认提交该销售出库单？【提交后将不能修改】')
    formLoading.value = true
    // 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesWmProductSalesSaveReqVO
      await updateProductSales(data)
    }
    // 提交出库单
    await submitProductSales(formData.value.id!)
    message.success('提交成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 执行拣货 */
async function handleStock() {
  try {
    formLoading.value = true
    // 校验出库数量与拣货数量是否一致
    const quantityMatch = await checkProductSalesQuantity(formData.value.id!)
    if (!quantityMatch) {
      await message.confirm('出库数量与拣货数量不一致，确认执行拣货？')
    }
    await stockProductSales(formData.value.id!)
    message.success('拣货成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 填写运单 */
async function handleShipping() {
  try {
    await message.confirm('确认提交运单信息？')
    formLoading.value = true
    const data = {
      id: formData.value.id,
      carrier: formData.value.carrier,
      shippingNumber: formData.value.shippingNumber
    } as MesWmProductSalesShippingReqVO
    await shippingProductSales(data)
    message.success('运单信息填写成功')
    dialogVisible.value = false
    emit('success')
  } catch {
  } finally {
    formLoading.value = false
  }
}

/** 执行出库 */
async function handleFinish() {
  try {
    await message.confirm('确认执行出库？执行后将扣减库存。')
    formLoading.value = true
    await finishProductSales(formData.value.id!)
    message.success('出库成功')
    dialogVisible.value = false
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
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="出库单编号" prop="code">
            <el-input
              v-model="formData.code"
              placeholder="请输入出库单编号"
              :disabled="isHeaderReadonly"
            >
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="出库单名称" prop="name">
            <el-input
              v-model="formData.name"
              placeholder="请输入出库单名称"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <!-- 选择发货通知单后，自动填写 salesOrderCode、客户、收货人等 -->
        <el-col :span="8">
          <el-form-item label="发货通知单" prop="noticeId">
            <WmSalesNoticeSelect
              v-model="formData.noticeId"
              :disabled="isHeaderReadonly"
              :status="MesWmSalesNoticeStatusEnum.APPROVED"
              @change="handleNoticeChange"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="销售订单编号" prop="salesOrderCode">
            <el-input
              v-model="formData.salesOrderCode"
              placeholder="请输入销售订单编号"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="出库日期" prop="salesDate">
            <el-date-picker
              v-model="formData.salesDate"
              type="date"
              value-format="x"
              placeholder="请选择出库日期"
              class="!w-1/1"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="客户" prop="clientId">
            <MdClientSelect v-model="formData.clientId" :disabled="isHeaderReadonly" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="收货人" prop="contactName">
            <el-input
              v-model="formData.contactName"
              placeholder="请输入收货人"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="联系方式" prop="contactTelephone">
            <el-input
              v-model="formData.contactTelephone"
              placeholder="请输入联系方式"
              :disabled="isHeaderReadonly"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="收货地址" prop="contactAddress">
            <el-input
              v-model="formData.contactAddress"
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
      <!-- 运输信息：填写运单/详情模式下展示，或已有运输数据时展示 -->
      <template v-if="isShipping || isDetail || formData.carrier || formData.shippingNumber">
        <el-divider content-position="left">运输信息</el-divider>
        <el-row>
          <el-col :span="8">
            <el-form-item label="承运商" prop="carrier">
              <el-input
                v-model="formData.carrier"
                placeholder="请输入承运商"
                :disabled="!isShipping && isHeaderReadonly"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="运输单号" prop="shippingNumber">
              <el-input
                v-model="formData.shippingNumber"
                placeholder="请输入运输单号"
                :disabled="!isShipping && isHeaderReadonly"
              />
            </el-form-item>
          </el-col>
        </el-row>
      </template>
    </el-form>
    <!-- 非新建模式展示行项目信息（出库物料） -->
    <template v-if="formData.id">
      <el-divider content-position="center">物料信息</el-divider>
      <ProductSalesLineList
        :sales-id="formData.id"
        :notice-id="formData.noticeId"
        :form-type="formType"
      />
    </template>
    <template #footer>
      <el-button v-if="isUpdate" @click="submitForm" type="primary" :disabled="formLoading">
        保 存
      </el-button>
      <el-button
        v-if="isUpdate && formData.status === MesWmProductSalesStatusEnum.PREPARE"
        v-hasPermi="['mes:wm-product-sales:submit']"
        @click="handleSubmit"
        type="warning"
        :disabled="formLoading"
      >
        提 交
      </el-button>
      <el-button v-if="isPick" @click="handleStock" type="primary" :disabled="formLoading">
        执行拣货
      </el-button>
      <el-button v-if="isShipping" @click="handleShipping" type="primary" :disabled="formLoading">
        确认填写
      </el-button>
      <el-button v-if="isFinish" @click="handleFinish" type="primary" :disabled="formLoading">
        确认出库
      </el-button>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
