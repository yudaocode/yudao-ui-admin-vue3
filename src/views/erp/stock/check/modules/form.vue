<!-- 库存盘点单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  ErpImportRespVO,
  ErpStockCheckRespVO,
  ErpStockCheckSaveReqVO
} from '@/api/erp/stock/check'

import {
  createStockCheck,
  getStockCheck,
  importStockCheckItem,
  importStockCheckItemTemplate,
  updateStockCheck
} from '@/api/erp/stock/check'
import { ExcelImportForm, formatExcelImportFailures } from '@/components/excel-import-form'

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
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开表单 */
async function open(type: string, id?: number) {
  formType.value = type
  resetForm()
  dialogVisible.value = true
  if (id) {
    formLoading.value = true
    try {
      const data = await getStockCheck(id)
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
}

/** 导入库存盘点单明细 */
function handleImport() {
  importFormRef.value?.open()
}

/** 拼接明细导入结果，失败原因最多展示 10 条 */
function formatImportItemsResult(result: ErpImportRespVO) {
  let text = '成功解析明细：' + result.rows.length + ' 条；'
  text += '\n失败数量：' + Object.keys(result.failureNames).length + ' 条;'
  return text + formatExcelImportFailures(result.failureNames, 10)
}

/** 导入明细：把后端解析的明细行追加到当前表单，并移除默认空行 */
function handleImportItems(result: ErpImportRespVO) {
  const rows = result.rows
  if (rows.length === 0) {
    return
  }
  // 新增表单默认初始化一行未选择产品的空行，导入时将其移除
  const validItems = (formData.value.items || []).filter((item) => item.productId)
  formData.value.items = [...validItems, ...rows]
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.items.length) {
    return message.warning('盘点项列表不能为空')
  }
  if (!(await itemFormRef.value?.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ErpStockCheckSaveReqVO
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

/** 供父组件打开表单弹窗 */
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
            <FileUpload :show-description="false" v-model="formData.fileUrl" />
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
    title="库存盘点明细导入"
    :import-api="importStockCheckItem"
    :template-api="importStockCheckItemTemplate"
    template-file-name="库存盘点单明细导入模板.xls"
    :format-result="formatImportItemsResult"
    @success="handleImportItems"
  />
</template>
