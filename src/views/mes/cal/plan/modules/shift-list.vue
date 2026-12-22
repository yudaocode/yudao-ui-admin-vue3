<!-- 排班计划班次列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesCalPlanShiftRespVO, MesCalPlanShiftSaveReqVO } from '@/api/mes/cal/plan/shift'

import {
  createPlanShift,
  deletePlanShift,
  getPlanShiftListByPlan,
  updatePlanShift
} from '@/api/mes/cal/plan/shift'

defineOptions({ name: 'CalShiftList' })

const props = defineProps<{
  planId: number // 排班计划编号
  formType: string // 表单的类型：create / update / detail
}>()

const isDetail = computed(() => props.formType === 'detail')

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const list = ref<MesCalPlanShiftRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getPlanShiftListByPlan(props.planId)
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const dialogType = ref('') // 表单的类型：create - 新增；update - 修改
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref({
  id: undefined as number | undefined,
  planId: undefined as number | undefined,
  sort: 1,
  name: undefined as string | undefined,
  startTime: undefined as string | undefined,
  endTime: undefined as string | undefined,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  sort: [{ required: true, message: '顺序不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '班次名称不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'blur' }],
  endTime: [{ required: true, message: '结束时间不能为空', trigger: 'blur' }]
})

/** 新增或编辑班次 */
function handleForm(type: string, row?: MesCalPlanShiftRespVO) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  dialogType.value = type
  resetForm()
  // 修改时，设置数据
  if (type === 'update' && row) {
    formData.value = {
      id: row.id,
      planId: row.planId,
      sort: row.sort,
      name: row.name,
      startTime: row.startTime,
      endTime: row.endTime,
      remark: row.remark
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
    const data = formData.value as MesCalPlanShiftSaveReqVO
    if (dialogType.value === 'create') {
      await createPlanShift(data)
      message.success(t('common.createSuccess'))
    } else {
      await updatePlanShift(data)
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
    planId: props.planId,
    sort: 1,
    name: undefined,
    startTime: undefined,
    endTime: undefined,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 删除班次 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePlanShift(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(
  () => props.planId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <ElButton
      v-if="!isDetail"
      type="primary"
      plain
      size="small"
      @click="handleForm('create')"
      class="mb-10px"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加班次
    </ElButton>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <ElTableColumn label="顺序" align="center" prop="sort" width="80" />
      <ElTableColumn label="班次名称" align="center" prop="name" min-width="120" />
      <ElTableColumn label="开始时间" align="center" prop="startTime" width="100" />
      <ElTableColumn label="结束时间" align="center" prop="endTime" width="100" />
      <ElTableColumn label="备注" align="center" prop="remark" min-width="150" />
      <ElTableColumn v-if="!isDetail" label="操作" align="center" width="120">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm('update', scope.row)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog :title="dialogTitle" v-model="dialogVisible" width="500px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <ElFormItem label="顺序" prop="sort">
          <ElInputNumber
            v-model="formData.sort"
            :min="1"
            controls-position="right"
            class="!w-1/1"
          />
        </ElFormItem>
        <ElFormItem label="班次名称" prop="name">
          <ElInput v-model="formData.name" placeholder="请输入班次名称" />
        </ElFormItem>
        <ElFormItem label="开始时间" prop="startTime">
          <ElTimePicker
            v-model="formData.startTime"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="请选择开始时间"
            class="!w-1/1"
          />
        </ElFormItem>
        <ElFormItem label="结束时间" prop="endTime">
          <ElTimePicker
            v-model="formData.endTime"
            format="HH:mm"
            value-format="HH:mm"
            placeholder="请选择结束时间"
            class="!w-1/1"
          />
        </ElFormItem>
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
