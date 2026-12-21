<!-- 发货通知行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmSalesNoticeLinePageReqVO,
  MesWmSalesNoticeLineRespVO,
  MesWmSalesNoticeLineSaveReqVO
} from '@/api/mes/wm/sales-notice/line'

import {
  createSalesNoticeLine,
  deleteSalesNoticeLine,
  getSalesNoticeLine,
  getSalesNoticeLinePage,
  updateSalesNoticeLine
} from '@/api/mes/wm/sales-notice/line'
import { DICT_TYPE } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'SalesNoticeLineList' })

const props = defineProps<{
  noticeId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesWmSalesNoticeLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmSalesNoticeLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  noticeId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.noticeId = props.noticeId
    const data = await getSalesNoticeLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除发货通知行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteSalesNoticeLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const lineFormType = ref('')
const formData = ref<Partial<MesWmSalesNoticeLineRespVO>>({
  id: undefined,
  noticeId: undefined,
  itemId: undefined,
  batchCode: undefined,
  quantity: undefined,
  oqcCheckFlag: true,
  remark: undefined
})
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '发货数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑发货通知行 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加发货通知单行' : '修改发货通知单行'
  lineFormType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getSalesNoticeLine(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = {
      ...formData.value,
      noticeId: props.noticeId
    } as MesWmSalesNoticeLineSaveReqVO
    if (lineFormType.value === 'create') {
      await createSalesNoticeLine(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateSalesNoticeLine(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    noticeId: undefined,
    itemId: undefined,
    batchCode: undefined,
    quantity: undefined,
    oqcCheckFlag: true,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <el-button v-if="isUpdate" type="primary" plain @click="handleForm('create')" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </el-button>
    <el-table
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
      border
      :row-key="(row: any) => row.id"
    >
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="发货数量" align="center" prop="quantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column label="是否检验" align="center" prop="oqcCheckFlag" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.oqcCheckFlag" />
        </template>
      </el-table-column>
      <el-table-column label="备注" align="center" prop="remark" min-width="120" />
      <el-table-column v-if="isUpdate" label="操作" align="center" width="120" fixed="right">
        <template #default="scope">
          <el-button
            v-if="isUpdate"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="发货数量" prop="quantity">
            <el-input-number
              v-model="formData.quantity"
              :precision="2"
              :min="0.01"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="批次号" prop="batchCode">
            <el-input v-model="formData.batchCode" placeholder="请输入批次号" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="是否检验" prop="oqcCheckFlag">
            <el-switch v-model="formData.oqcCheckFlag" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
