<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1080">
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
          <el-form-item label="出库单号" prop="no">
            <el-input disabled v-model="formData.no" placeholder="保存时自动生成" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="出库时间" prop="outTime">
            <el-date-picker
              v-model="formData.outTime"
              type="date"
              value-format="x"
              placeholder="选择出库时间"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="客户" prop="customerId">
            <el-select
              v-model="formData.customerId"
              clearable
              filterable
              placeholder="请选择客户"
              class="!w-1/1"
            >
              <el-option
                v-for="item in customerList"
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
            <UploadFile :is-show-tip="false" v-model="formData.fileUrl" :limit="1" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 子表的表单 -->
    <ContentWrap>
      <el-tabs v-model="subTabsName" class="-mt-15px -mb-10px">
        <el-tab-pane label="出库产品清单" name="item">
          <StockOutItemForm
            ref="itemFormRef"
            :items="formData.items"
            :disabled="disabled"
            @import="openImportForm"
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
    action="/erp/stock-out"
    title="其它出库明细导入"
    businessName="明细"
    templateFileName="其它出库明细导入模板.xls"
    mode="rows"
    :show-update-support="false"
    @success="handleImportItems"
  />
</template>
<script setup lang="ts">
import * as StockOutApi from '@/api/erp/stock/out'
import StockOutItemForm from './item-form.vue'
import * as CustomerApi from '@/api/erp/sale/customer'

/** 其它出库表单数据：明细由子表组件维护 */
type StockOutFormData = Omit<Partial<StockOutApi.ErpStockOutRespVO>, 'items'> & {
  items: { productId?: number }[] // 出库明细
}

/** ERP 其它出库单表单 */
defineOptions({ name: 'StockOutForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const formData = ref<StockOutFormData>({
  id: undefined,
  customerId: undefined,
  outTime: undefined,
  remark: undefined,
  fileUrl: '',
  items: [] as { productId?: number }[],
  no: undefined
})
const formRules = reactive({
  outTime: [{ required: true, message: '出库时间不能为空', trigger: 'blur' }]
})
const disabled = computed(() => formType.value === 'detail')
const formRef = ref() // 表单 Ref
const customerList = ref<CustomerApi.ErpCustomerRespVO[]>([]) // 客户列表

/** 子表的表单 */
const subTabsName = ref('item')
const itemFormRef = ref()

/** Excel 明细导入 */
const importFormRef = ref()
const openImportForm = () => {
  importFormRef.value.open()
}
/** 导入明细：把后端解析的明细行追加到当前表单，并移除默认空行 */
const handleImportItems = (rows: any[]) => {
  // 新增表单默认初始化一行未选择产品的空行，导入时将其移除
  const validItems = (formData.value.items || []).filter((item) => item.productId)
  formData.value.items = [...validItems, ...rows]
}

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await StockOutApi.getStockOut(id)
    } finally {
      formLoading.value = false
    }
  }
  // 加载客户列表
  customerList.value = await CustomerApi.getCustomerSimpleList()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  await itemFormRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as unknown as StockOutApi.ErpStockOutSaveReqVO
    if (formType.value === 'create') {
      await StockOutApi.createStockOut(data)
      message.success(t('common.createSuccess'))
    } else {
      await StockOutApi.updateStockOut(data)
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
const resetForm = () => {
  formData.value = {
    id: undefined,
    customerId: undefined,
    outTime: undefined,
    remark: undefined,
    fileUrl: '',
    items: [],
    no: undefined
  }
  formRef.value?.resetFields()
}
</script>
