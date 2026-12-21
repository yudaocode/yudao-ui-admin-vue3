<!-- 到货通知单行列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesWmArrivalNoticeLinePageReqVO,
  MesWmArrivalNoticeLineRespVO,
  MesWmArrivalNoticeLineSaveReqVO
} from '@/api/mes/wm/arrival-notice/line'

import {
  createArrivalNoticeLine,
  deleteArrivalNoticeLine,
  getArrivalNoticeLine,
  getArrivalNoticeLinePage,
  updateArrivalNoticeLine
} from '@/api/mes/wm/arrival-notice/line'
import { DICT_TYPE } from '@/utils/constants'
import { MdItemSelect } from '@/views/mes/md/item/components'

defineOptions({ name: 'ArrivalNoticeLineList' })

const props = defineProps<{
  noticeId: number
  formType?: string
}>()

const { t } = useI18n()
const message = useMessage()

const isEditable = computed(() => ['create', 'update'].includes(props.formType || ''))

const loading = ref(false)
const list = ref<MesWmArrivalNoticeLineRespVO[]>([])
const total = ref(0)
const queryParams = reactive<MesWmArrivalNoticeLinePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  noticeId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.noticeId = props.noticeId
    const data = await getArrivalNoticeLinePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除到货通知单行 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteArrivalNoticeLine(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

const dialogVisible = ref(false)
const title = computed(() => `${lineFormType.value === 'update' ? '修改' : '添加'}到货通知单行`)
const lineFormType = ref('')
const formLoading = ref(false)
const defaultData: Partial<MesWmArrivalNoticeLineRespVO> = {
  id: undefined,
  noticeId: undefined,
  itemId: undefined,
  arrivalQuantity: undefined,
  iqcCheckFlag: false,
  remark: undefined
}
const formData = ref<Partial<MesWmArrivalNoticeLineRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  itemId: [{ required: true, message: '物料不能为空', trigger: 'change' }],
  arrivalQuantity: [
    { required: true, message: '到货数量不能为空', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '到货数量必须大于0', trigger: 'blur' }
  ],
  iqcCheckFlag: [{ required: true, message: '是否检验不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑到货通知单行 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  lineFormType.value = id ? 'update' : 'create'
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      const data = await getArrivalNoticeLine(id)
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
      noticeId: props.noticeId
    } as MesWmArrivalNoticeLineSaveReqVO
    if (lineFormType.value === 'update') {
      await updateArrivalNoticeLine(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createArrivalNoticeLine(data)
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
      <Icon icon="ep:plus" class="mr-5px" /> 添加物料
    </ElButton>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="物料编码" align="center" prop="itemCode" min-width="120" />
      <ElTableColumn label="物料名称" align="center" prop="itemName" min-width="140" />
      <ElTableColumn label="规格型号" align="center" prop="specification" min-width="120" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="到货数量" align="center" prop="arrivalQuantity" width="100" />
      <ElTableColumn label="是否检验" align="center" prop="iqcCheckFlag" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.iqcCheckFlag" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="合格数量" align="center" prop="qualifiedQuantity" width="100" />
      <ElTableColumn label="检验单号" align="center" prop="iqcCode" min-width="140" />
      <ElTableColumn label="备注" align="center" prop="remark" min-width="120" />
      <ElTableColumn v-if="isEditable" label="操作" align="center" width="120">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row.id)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </div>

  <!-- 添加/编辑行弹窗 -->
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
          <ElFormItem label="物料" prop="itemId">
            <MdItemSelect v-model="formData.itemId" placeholder="请选择物料" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="到货数量" prop="arrivalQuantity">
            <ElInputNumber
              v-model="formData.arrivalQuantity"
              :precision="2"
              :min="0.01"
              controls-position="right"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="是否检验" prop="iqcCheckFlag">
            <ElSwitch v-model="formData.iqcCheckFlag" />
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
