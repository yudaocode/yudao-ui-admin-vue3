<!-- 流转卡工序记录列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesProCardProcessRespVO,
  MesProCardProcessSaveReqVO
} from '@/api/mes/pro/card/process'

import {
  createCardProcess,
  deleteCardProcess,
  getCardProcessPage,
  updateCardProcess
} from '@/api/mes/pro/card/process'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { ProProcessSelect } from '@/views/mes/pro/process/components'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'CardProcessList' })

const props = defineProps<{
  cardId: number
  disabled?: boolean
}>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const processList = ref<MesProCardProcessRespVO[]>([])
const processTotal = ref(0)
const processQueryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  cardId: undefined as number | undefined
})

/** 刷新工序记录列表 */
async function getProcessList() {
  loading.value = true
  try {
    processQueryParams.cardId = props.cardId
    const data = await getCardProcessPage(processQueryParams)
    processList.value = data.list
    processTotal.value = data.total
  } finally {
    loading.value = false
  }
}

/** 删除工序记录 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteCardProcess(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await getProcessList()
}

const processDialogVisible = ref(false)
const processDialogTitle = ref('')
const processFormLoading = ref(false)
const processFormRef = ref<FormInstance>()
const processFormData = ref({
  id: undefined as number | undefined,
  cardId: undefined as number | undefined,
  sort: undefined as number | undefined,
  processId: undefined as number | undefined,
  inputTime: undefined as any,
  outputTime: undefined as any,
  inputQuantity: undefined as number | undefined,
  outputQuantity: undefined as number | undefined,
  unqualifiedQuantity: undefined as number | undefined,
  workstationId: undefined as number | undefined,
  userId: undefined as number | undefined,
  remark: undefined as string | undefined
})
const processFormRules = reactive<FormRules>({
  inputTime: [
    {
      validator: (_rule, _value, callback) => {
        const { inputTime, outputTime } = processFormData.value
        if (
          inputTime != null &&
          inputTime !== '' &&
          outputTime != null &&
          outputTime !== '' &&
          Number(inputTime) > Number(outputTime)
        ) {
          callback(new Error('进入工序时间不能晚于出工序时间'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  unqualifiedQuantity: [
    {
      validator: (_rule, _value, callback) => {
        const { outputQuantity, unqualifiedQuantity } = processFormData.value
        if (
          outputQuantity != null &&
          unqualifiedQuantity != null &&
          unqualifiedQuantity > outputQuantity
        ) {
          callback(new Error('不合格数量不能大于产出数量'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ]
})

/** 打开工序记录表单 */
function openProcessForm(type: string, row?: any) {
  processDialogVisible.value = true
  processDialogTitle.value = type === 'create' ? '新增工序记录' : '编辑工序记录'
  if (type === 'create') {
    processFormData.value = {
      id: undefined,
      cardId: props.cardId,
      sort: undefined,
      processId: undefined,
      inputTime: undefined,
      outputTime: undefined,
      inputQuantity: undefined,
      outputQuantity: undefined,
      unqualifiedQuantity: undefined,
      workstationId: undefined,
      userId: undefined,
      remark: undefined
    }
  } else {
    processFormData.value = {
      id: row.id,
      cardId: row.cardId,
      sort: row.sort,
      processId: row.processId,
      inputTime: row.inputTime,
      outputTime: row.outputTime,
      inputQuantity: row.inputQuantity,
      outputQuantity: row.outputQuantity,
      unqualifiedQuantity: row.unqualifiedQuantity,
      workstationId: row.workstationId,
      userId: row.userId,
      remark: row.remark
    }
  }
  processFormRef.value?.resetFields()
}

/** 提交工序记录表单 */
async function submitProcessForm() {
  // 校验表单
  const valid = await processFormRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  processFormLoading.value = true
  try {
    // 提交请求
    const data = processFormData.value as MesProCardProcessSaveReqVO
    if (processFormData.value.id) {
      await updateCardProcess(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createCardProcess(data)
      message.success(t('common.createSuccess'))
    }
    processDialogVisible.value = false
    // 刷新列表
    await getProcessList()
  } finally {
    processFormLoading.value = false
  }
}

/** 初始化 */
onMounted(getProcessList)
</script>

<template>
  <div class="overflow-hidden">
    <!-- 操作按钮 -->
    <div class="mb-10px" v-if="!disabled">
      <ElButton type="primary" plain @click="openProcessForm('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 新增
      </ElButton>
    </div>

    <!-- 工序记录列表 -->
    <ElTable v-loading="loading" :data="processList" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="序号" align="center" prop="sort" width="60" />
      <ElTableColumn label="工序名称" align="center" prop="processName" min-width="120" />
      <ElTableColumn label="工序编码" align="center" prop="processCode" width="120" />
      <ElTableColumn
        label="进入工序时间"
        align="center"
        prop="inputTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="出工序时间"
        align="center"
        prop="outputTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="投入数量" align="center" prop="inputQuantity" width="100" />
      <ElTableColumn label="产出数量" align="center" prop="outputQuantity" width="100" />
      <ElTableColumn label="不良品数量" align="center" prop="unqualifiedQuantity" width="100" />
      <ElTableColumn label="工位编码" align="center" prop="workstationCode" width="120" />
      <ElTableColumn label="工位名称" align="center" prop="workstationName" min-width="120" />
      <ElTableColumn label="操作人" align="center" prop="nickname" width="100" />
      <ElTableColumn label="操作" align="center" width="160" v-if="!disabled">
        <template #default="scope">
          <ElButton link type="primary" @click="openProcessForm('update', scope.row)">
            编辑
          </ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="processTotal"
      v-model:page="processQueryParams.pageNo"
      v-model:limit="processQueryParams.pageSize"
      @pagination="getProcessList"
    />

    <!-- 工序记录编辑弹窗（内联） -->
    <Dialog :title="processDialogTitle" v-model="processDialogVisible" width="960px">
      <ElForm
        ref="processFormRef"
        :model="processFormData"
        :rules="processFormRules"
        label-width="120px"
        v-loading="processFormLoading"
      >
        <ElRow>
          <ElCol :span="12">
            <ElFormItem label="序号" prop="sort">
              <ElInputNumber v-model="processFormData.sort" :min="0" class="!w-1/1" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="工序" prop="processId">
              <ProProcessSelect v-model="processFormData.processId" />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="12">
            <ElFormItem label="进入工序时间" prop="inputTime">
              <ElDatePicker
                v-model="processFormData.inputTime"
                type="datetime"
                placeholder="请选择时间"
                value-format="x"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="出工序时间" prop="outputTime">
              <ElDatePicker
                v-model="processFormData.outputTime"
                type="datetime"
                placeholder="请选择时间"
                value-format="x"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="8">
            <ElFormItem label="投入数量" prop="inputQuantity">
              <ElInputNumber
                v-model="processFormData.inputQuantity"
                :min="0"
                :precision="2"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="产出数量" prop="outputQuantity">
              <ElInputNumber
                v-model="processFormData.outputQuantity"
                :min="0"
                :precision="2"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="不合格数量" prop="unqualifiedQuantity">
              <ElInputNumber
                v-model="processFormData.unqualifiedQuantity"
                :min="0"
                :precision="2"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="12">
            <ElFormItem label="工位" prop="workstationId">
              <MdWorkstationSelect v-model="processFormData.workstationId" />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="操作人" prop="userId">
              <UserDialogSelect v-model="processFormData.userId" />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="备注" prop="remark">
              <ElInput type="textarea" v-model="processFormData.remark" placeholder="请输入备注" />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </ElForm>
      <template #footer>
        <ElButton @click="submitProcessForm" type="primary" :disabled="processFormLoading">
          确 定
        </ElButton>
        <ElButton @click="processDialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
