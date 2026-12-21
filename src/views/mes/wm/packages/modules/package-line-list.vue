<!-- 装箱单装箱明细列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmPackageLinePageReqVO,
  MesWmPackageLineRespVO,
  MesWmPackageLineSaveReqVO
} from '@/api/mes/wm/packages/line'

import {
  createPackageLine,
  deletePackageLine,
  getPackageLine,
  getPackageLinePage,
  updatePackageLine
} from '@/api/mes/wm/packages/line'
import { dateColumnFormatter } from '@/utils/date'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import { MesProWorkOrderStatusEnum } from '@/utils/constants'

defineOptions({ name: 'PackageLineList' })

const props = defineProps<{
  packageId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()

const isEditable = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesWmPackageLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmPackageLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  packageId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // TODO @芋艿：需确认“父箱详情 -> 装箱清单”是否要和【对齐】一样，自动汇总当前箱及其子孙箱明细；
    // 目前前端仅传当前 packageId，最终查询范围取决于后端 package-line/page 的实现。
    queryParams.packageId = props.packageId
    const data = await getPackageLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除装箱明细 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePackageLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '编辑' : '新增'}装箱明细`)
const lineFormType = ref('')
const formLoading = ref(false)
const defaultData: Partial<MesWmPackageLineSaveReqVO> = {
  id: undefined,
  packageId: undefined,
  materialStockId: undefined,
  itemId: undefined,
  quantity: undefined,
  workOrderId: undefined,
  expireDate: undefined,
  remark: undefined
}
const formData = ref<Partial<MesWmPackageLineSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  workOrderId: [{ required: true, message: '请选择生产工单', trigger: 'change' }],
  itemId: [{ required: true, message: '请选择产品物料', trigger: 'change' }],
  quantity: [
    { required: true, message: '装箱数量不能为空', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '装箱数量必须大于0', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 新增或编辑装箱明细 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getPackageLine(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data as any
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
      packageId: props.packageId
    } as MesWmPackageLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updatePackageLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createPackageLine(data)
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <div class="overflow-hidden">
    <ElButton v-if="isEditable" type="primary" plain @click="handleForm()" class="mb-10px">
      <Icon icon="ep:plus" class="mr-5px" /> 添加明细
    </ElButton>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="产品物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="产品物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="装箱数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="生产工单编号" align="center" prop="workOrderCode" min-width="140" />
      <!-- TODO @芋艿：批次号？到底怎么设置好？ -->
      <ElTableColumn label="批次号" align="center" prop="batchCode" min-width="120" />
      <ElTableColumn
        label="有效期"
        align="center"
        prop="expireDate"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn v-if="isEditable" label="操作" align="center" width="120">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row.id)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑明细弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="生产工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="产品物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="装箱数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :precision="2"
              :min="0.01"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- TODO @芋艿：批次号？到底怎么设置好？ -->
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="有效期" prop="expireDate">
            <ElDatePicker
              v-model="formData.expireDate"
              type="date"
              value-format="x"
              placeholder="请选择有效期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
