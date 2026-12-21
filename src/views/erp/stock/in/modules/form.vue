<!-- 其它入库单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'
import type { ErpImportRespVO, ErpStockInRespVO, ErpStockInSaveReqVO } from '@/api/erp/stock/in'

import { getSupplierSimpleList } from '@/api/erp/purchase/supplier'
import {
  createStockIn,
  getStockIn,
  importStockInItem,
  importStockInItemTemplate,
  updateStockIn
} from '@/api/erp/stock/in'
import { ExcelImportForm, formatExcelImportFailures } from '@/components/excel-import-form'

import StockInItemForm from './item-form.vue'

/** 其它入库表单数据：明细由子表组件维护 */
type StockInFormData = Omit<Partial<ErpStockInRespVO>, 'items'> & {
  items: { productId?: number }[]
}

defineOptions({ name: 'StockInForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑；detail 详情
const title = computed(() => (formType.value ? t('action.' + formType.value) : ''))
const formLoading = ref(false)
const formData = ref<StockInFormData>({
  id: undefined,
  supplierId: undefined,
  inTime: undefined,
  remark: undefined,
  fileUrl: '',
  items: [],
  no: undefined
})
const formRules = reactive<FormRules<StockInFormData>>({
  inTime: [{ required: true, message: '入库时间不能为空', trigger: 'blur' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref<FormInstance>()
const supplierList = ref<ErpSupplierRespVO[]>([])
const subTabsName = ref('item')
const itemFormRef = ref<InstanceType<typeof StockInItemForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()

/** 打开表单 */
async function open(type: string, id?: number) {
  formType.value = type
  resetForm()
  dialogVisible.value = true
  if (id) {
    formLoading.value = true
    try {
      const data = await getStockIn(id)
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
  // 加载供应商列表
  supplierList.value = await getSupplierSimpleList()
}

/** 导入其它入库单明细 */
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
    return message.warning('入库项列表不能为空')
  }
  if (!(await itemFormRef.value?.validate())) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ErpStockInSaveReqVO
    if (formType.value === 'create') {
      await createStockIn(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateStockIn(data)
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
    supplierId: undefined,
    inTime: undefined,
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
          <el-form-item label="入库单号" prop="no">
            <el-input disabled v-model="formData.no" placeholder="保存时自动生成" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="入库时间" prop="inTime">
            <el-date-picker
              v-model="formData.inTime"
              type="date"
              value-format="x"
              placeholder="选择入库时间"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="供应商" prop="supplierId">
            <el-select
              v-model="formData.supplierId"
              clearable
              filterable
              placeholder="请选择供应商"
              class="!w-1/1"
            >
              <el-option
                v-for="item in supplierList"
                :key="item.id"
                :label="item.name"
                :value="item.id"
              />
            </el-select>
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
        <el-tab-pane label="入库产品清单" name="item">
          <StockInItemForm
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
    title="其它入库明细导入"
    :import-api="importStockInItem"
    :template-api="importStockInItemTemplate"
    template-file-name="其它入库单明细导入模板.xls"
    :format-result="formatImportItemsResult"
    @success="handleImportItems"
  />
</template>
