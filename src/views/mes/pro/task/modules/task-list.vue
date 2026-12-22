<!-- 生产任务列表（工单维度，排产对话框内使用） -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProTaskRespVO, MesProTaskSaveReqVO } from '@/api/mes/pro/task'

import { createTask, deleteTask, getTask, getTaskPage, updateTask } from '@/api/mes/pro/task'
import { dateTimeColumnFormatter } from '@/utils/date'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'

defineOptions({ name: 'ProTaskList' })

const props = defineProps<{
  workOrderId: number
  routeId: number
  processId: number
  itemId?: number
  colorCode?: string
  disabled?: boolean
}>()

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const list = ref<MesProTaskRespVO[]>([])

const dialogVisible = ref(false)
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增生产任务',
    update: '编辑生产任务',
    detail: '生产任务详情'
  }
  return titles[formType.value] || ''
})
const formLoading = ref(false)
const formType = ref('')
const isDetail = computed(() => formType.value === 'detail')
const formData = ref<Partial<MesProTaskSaveReqVO>>({})
const formRules = reactive<FormRules>({
  workstationId: [{ required: true, message: '工作站不能为空', trigger: 'change' }],
  quantity: [
    { required: true, message: '排产数量不能为空', trigger: 'blur' },
    { type: 'number', min: 0.01, message: '排产数量必须大于 0', trigger: 'blur' }
  ],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  duration: [{ required: true, message: '生产时长不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getTaskPage({
      workOrderId: props.workOrderId,
      routeId: props.routeId,
      processId: props.processId,
      pageNo: 1,
      pageSize: 100
    })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

/** 打开表单弹窗 */
async function handleForm(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (type === 'create') {
    formData.value.workOrderId = props.workOrderId!
    formData.value.routeId = props.routeId!
    formData.value.processId = props.processId!
    formData.value.itemId = props.itemId!
    formData.value.colorCode = props.colorCode || '#00AEF3'
  } else if (id) {
    formLoading.value = true
    try {
      const data = await getTask(id)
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
    const data = formData.value
    if (formType.value === 'create') {
      await createTask(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTask(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除任务 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTask(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 计算结束时间：开始时间 + 生产时长 × 8小时 */
function handleDurationChange() {
  if (formData.value.startTime && formData.value.duration) {
    const start =
      typeof formData.value.startTime === 'number'
        ? formData.value.startTime
        : new Date(formData.value.startTime).getTime()
    formData.value.endTime = start + formData.value.duration * 8 * 3600 * 1000
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    workOrderId: undefined,
    workstationId: undefined,
    routeId: undefined,
    processId: undefined,
    itemId: undefined,
    quantity: undefined,
    startTime: undefined,
    duration: 1,
    endTime: undefined,
    colorCode: undefined,
    remark: undefined
  }
  formRef.value?.resetFields()
}

watch(
  () => formData.value.startTime,
  () => handleDurationChange()
)

watch(
  () => props.processId,
  () => handleRefresh()
)

/** 初始化 */
onMounted(handleRefresh)

defineExpose({ handleRefresh })
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <div v-if="!disabled" class="mb-10px">
      <ElButton
        type="primary"
        plain
        @click="handleForm('create')"
        v-hasPermi="['mes:pro-task:create']"
      >
        <Icon icon="ep:plus" class="mr-5px" /> 新增任务
      </ElButton>
    </div>

    <!-- 任务列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="任务编码" align="center" prop="code" width="140" />
      <ElTableColumn label="任务名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="工作站编号" align="center" prop="workstationCode" width="120" />
      <ElTableColumn label="工作站名称" align="center" prop="workstationName" width="120" />
      <ElTableColumn label="排产数量" align="center" prop="quantity" width="100" />
      <ElTableColumn label="已生产数量" align="center" prop="producedQuantity" width="100" />
      <ElTableColumn
        label="开始生产时间"
        align="center"
        prop="startTime"
        :formatter="dateTimeColumnFormatter"
        width="170"
      />
      <ElTableColumn label="生产时长" align="center" prop="duration" width="80" />
      <ElTableColumn
        label="预计完成时间"
        align="center"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="170"
      />
      <ElTableColumn label="显示颜色" align="center" prop="colorCode" width="100">
        <template #default="scope">
          <div
            :style="{
              background: scope.row.colorCode || '#00AEF3',
              width: '20px',
              height: '20px',
              borderRadius: '4px',
              margin: '0 auto'
            }"
          ></div>
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="!disabled" label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['mes:pro-task:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:pro-task:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </div>

  <!-- 添加/编辑任务弹窗 -->
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="工作站" prop="workstationId">
            <MdWorkstationSelect v-model="formData.workstationId" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="排产数量" prop="quantity">
            <ElInputNumber
              v-model="formData.quantity"
              :min="0.01"
              :precision="2"
              class="!w-1/1"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="甘特颜色" prop="colorCode">
            <ElColorPicker v-model="formData.colorCode" :disabled="isDetail" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="8">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              type="datetime"
              placeholder="请选择开始时间"
              value-format="x"
              class="!w-1/1"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产时长" prop="duration">
            <ElInputNumber
              v-model="formData.duration"
              :min="1"
              :precision="0"
              class="!w-1/1"
              :disabled="isDetail"
              @change="handleDurationChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="结束时间">
            <ElDatePicker
              v-model="formData.endTime"
              type="datetime"
              disabled
              value-format="x"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              type="textarea"
              v-model="formData.remark"
              placeholder="请输入备注"
              :disabled="isDetail"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer v-if="!isDetail">
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
