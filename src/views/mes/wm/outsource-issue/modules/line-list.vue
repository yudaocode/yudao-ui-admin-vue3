<!-- 物料发料单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmOutsourceIssueLinePageReqVO,
  MesWmOutsourceIssueLineRespVO,
  MesWmOutsourceIssueLineSaveReqVO
} from '@/api/mes/wm/outsource-issue/line'

import {
  createOutsourceIssueLine,
  deleteOutsourceIssueLine,
  getOutsourceIssueLine,
  getOutsourceIssueLinePage,
  updateOutsourceIssueLine
} from '@/api/mes/wm/outsource-issue/line'
import { MdItemSelect } from '@/views/mes/md/item/components'

import OutsourceIssueDetailList from './detail-list.vue'
import OutsourceIssueDetailForm from './detail-form.vue'

defineOptions({ name: 'OutsourceIssueLineList' })

const props = defineProps<{
  issueId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isUpdate = computed(() => ['create', 'update'].includes(props.formType))
const isStock = computed(() => props.formType === 'stock') // 是否为拣货模式

// ==================== 列表 ====================

const loading = ref(false)
const list = ref<MesWmOutsourceIssueLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmOutsourceIssueLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  issueId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.issueId = props.issueId
    const data = await getOutsourceIssueLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除物料发料单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOutsourceIssueLine(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

// ==================== 添加/编辑表单 ====================

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '修改' : '添加'}物料发料单行`)
const lineFormType = ref('')
const formLoading = ref(false)
const defaultData: Partial<MesWmOutsourceIssueLineRespVO> = {
  id: undefined,
  issueId: undefined,
  itemId: undefined,
  quantity: undefined,
  batchId: undefined,
  batchCode: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmOutsourceIssueLineRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '发料数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑物料发料单行 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getOutsourceIssueLine(id)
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
  formLoading.value = true
  try {
    // 提交请求
    const data = {
      ...formData.value,
      issueId: props.issueId
    } as MesWmOutsourceIssueLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updateOutsourceIssueLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createOutsourceIssueLine(data)
      message.success(t('common.createSuccess'))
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

// ==================== 展开行：发料明细 ====================

const detailListRefs = ref<Record<number, InstanceType<typeof OutsourceIssueDetailList>>>({})

/** 缓存子组件 ref */
function setDetailListRef(lineId: number, el: any) {
  if (el) {
    detailListRefs.value[lineId] = el
  }
}

// ==================== 发料明细表单（LineList 层级持有） ====================

const detailFormRef = ref<InstanceType<typeof OutsourceIssueDetailForm>>()

/** 拣货：直接打开明细创建表单 */
function handlePicking(lineId: number) {
  const row = list.value.find((r) => r.id === lineId)
  openDetailForm(lineId, row?.itemId)
}

/** 打开发料明细表单 */
function openDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormRef.value?.open(lineId, itemId, detailId)
}

/** 明细表单提交成功后，刷新已展开行的 DetailList */
function onDetailFormSuccess(lineId: number) {
  detailListRefs.value[lineId]?.handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <el-button v-if="isUpdate" type="primary" plain @click="handleForm()" class="mb-10px">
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
      <el-table-column type="expand">
        <template #default="scope">
          <OutsourceIssueDetailList
            :ref="(el: any) => setDetailListRef(scope.row.id, el)"
            :issue-id="props.issueId"
            :line-id="scope.row.id"
            :item-id="scope.row.itemId"
            :form-type="props.formType"
            @edit-detail="
              (detailId: number) => openDetailForm(scope.row.id, scope.row.itemId, detailId)
            "
          />
        </template>
      </el-table-column>
      <el-table-column label="物料编码" align="center" prop="itemCode" min-width="120" />
      <el-table-column label="物料名称" align="center" prop="itemName" min-width="140" />
      <el-table-column label="规格型号" align="center" prop="specification" min-width="120" />
      <el-table-column label="单位" align="center" prop="unitMeasureName" width="80" />
      <el-table-column label="领料数量" align="center" prop="quantity" width="100" />
      <el-table-column label="批次号" align="center" prop="batchCode" min-width="120" />
      <el-table-column
        label="备注"
        align="center"
        prop="remark"
        min-width="150"
        show-overflow-tooltip
      />
      <el-table-column
        v-if="isUpdate || isStock"
        label="操作"
        align="center"
        width="160"
        fixed="right"
      >
        <template #default="scope">
          <el-button v-if="isUpdate" link type="primary" @click="handleForm(scope.row.id)">
            编辑
          </el-button>
          <el-button v-if="isUpdate" link type="danger" @click="handleDelete(scope.row.id)">
            删除
          </el-button>
          <el-button v-if="isStock" link type="success" @click="handlePicking(scope.row.id)">
            拣货
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-row>
        <el-col :span="8">
          <el-form-item label="物料" prop="itemId" required>
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="发料数量" prop="quantity" required>
            <el-input-number
              v-model="formData.quantity"
              :precision="2"
              :min="0"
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

  <!-- 发料明细添加/编辑弹窗 -->
  <OutsourceIssueDetailForm
    ref="detailFormRef"
    :issue-id="props.issueId"
    @success="onDetailFormSuccess"
  />
</template>
