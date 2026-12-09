<!-- 库存盘点单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpStockCheckRespVO, ErpStockCheckSaveReqVO } from '@/api/erp/stock/check'

import { createStockCheck, getStockCheck, updateStockCheck } from '@/api/erp/stock/check'

import StockCheckItemForm from './item-form.vue'

/** 库存盘点表单数据：明细由子表组件维护 */
type StockCheckFormData = Omit<Partial<ErpStockCheckRespVO>, 'items'> & {
  items: { productId?: number }[]
}

defineOptions({ name: 'StockCheckForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑；detail 详情
const title = computed(() => (formType.value ? t('action.' + formType.value) : ''))
const formLoading = ref(false)
const formData = ref<StockCheckFormData>({
  id: undefined,
  checkTime: undefined,
  remark: undefined,
  fileUrl: '',
  items: [],
  no: undefined
})
const formRules = reactive<FormRules<StockCheckFormData>>({
  checkTime: [{ required: true, message: '盘点时间不能为空', trigger: 'blur' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref<FormInstance>()
const subTabsName = ref('item')
const itemFormRef = ref<InstanceType<typeof StockCheckItemForm>>()
const importFormRef = ref()

/** 打开表单 */
async function open(type: string, id?: number) {
  formType.value = type
  resetForm()
  dialogVisible.value = true
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getStockCheck(id)
    } finally {
      formLoading.value = false
    }
  }
}

/** 导入库存盘点单明细 */
function handleImport() {
  importFormRef.value?.open()
}

/** 导入明细：把后端解析的明细行追加到当前表单，并移除默认空行 */
function handleImportItems(rows: any[]) {
  // 新增表单默认初始化一行未选择产品的空行，导入时将其移除
  const validItems = (formData.value.items || []).filter((item) => item.productId)
  formData.value.items = [...validItems, ...rows]
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  await itemFormRef.value!.validate()
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as unknown as ErpStockCheckSaveReqVO
    if (formType.value === 'create') {
      await createStockCheck(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateStockCheck(data)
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
  formData.value = {
    id: undefined,
    checkTime: undefined,
    remark: undefined,
    fileUrl: '',
    items: [],
    no: undefined
  }
  formRef.value?.resetFields()
}

defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="1080">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="disabled"
    >
      <el-row :gutter="20">
        <el-col :span="8">
          <el-form-item label="盘点单号" prop="no">
            <el-input disabled v-model="formData.no" placeholder="保存时自动生成" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="盘点时间" prop="checkTime">
            <el-date-picker
              v-model="formData.checkTime"
              type="date"
              value-format="x"
              placeholder="选择盘点时间"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="16">
          <el-form-item label="备注" prop="remark">
            <el-input
              type="textarea"
              v-model="formData.remark"
              :rows="1"
              placeholder="请输入备注"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="附件" prop="fileUrl">
            <UploadFile :is-show-tip="false" v-model="formData.fileUrl" :limit="1" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 子表的表单 -->
    <ContentWrap>
      <el-tabs v-model="subTabsName" class="-mt-15px -mb-10px">
        <el-tab-pane label="盘点产品清单" name="item">
          <StockCheckItemForm
            ref="itemFormRef"
            :items="formData.items"
            :disabled="disabled"
            @import="handleImport"
          />
        </el-tab-pane>
      </el-tabs>
    </ContentWrap>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading" v-if="!disabled">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <ExcelImportForm
    ref="importFormRef"
    action="/erp/stock-check"
    title="库存盘点明细导入"
    businessName="明细"
    templateFileName="库存盘点明细导入模板.xls"
    mode="rows"
    :show-update-support="false"
    @success="handleImportItems"
  />
</template>
