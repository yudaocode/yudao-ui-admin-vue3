<script setup lang="ts">
import type { OaTravelApplyRespVO, OaTravelApplySaveReqVO } from '@/api/oa/travel/apply'
import type { FormInstance } from 'element-plus'

import dayjs from 'dayjs'

import { createTravelApply, getTravelApply, updateTravelApply } from '@/api/oa/travel/apply'
import { AreaCascader } from '@/views/system/area/components'
import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'

defineOptions({ name: 'OaTravelApplyForm' })

const emit = defineEmits<{
  success: []
}>() // 保存成功后刷新列表

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaTravelApplySaveReqVO & Partial<OaTravelApplyRespVO>>({
  status: BpmProcessInstanceStatus.NOT_START,
  items: [],
  fileUrls: []
}) // 单据
const formRules = reactive({
  reason: [{ required: true, message: '出差事由不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开始日期不能为空', trigger: 'change' }],
  endTime: [{ required: true, message: '结束日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

const days = computed(() => {
  if (!formData.value.startTime || !formData.value.endTime) {
    return undefined
  }
  return Math.ceil(
    dayjs(Number(formData.value.endTime)).diff(
      dayjs(Number(formData.value.startTime)),
      'hour',
      true
    ) / 24
  )
}) // 按经过的时长计算天数，以 24 小时为一天，向上取整

/** 新增明细 */
function addItem() {
  formData.value.items.push({})
}

/** 删除明细 */
function deleteItem(index: number) {
  formData.value.items.splice(index, 1)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type) + '出差申请'
  resetForm()
  // 修改时，加载单据及明细
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    formData.value = await getTravelApply(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单：保存草稿，审批由列表发起 */
async function submitForm() {
  // 1. 校验表单及明细
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.items.length) {
    return message.warning('请添加行程明细')
  }
  // 2. 保存单据
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateTravelApply(formData.value)
    } else {
      formData.value.id = await createTravelApply(formData.value)
    }
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单，避免再次新增时带入上次单据 */
function resetForm() {
  formData.value = { status: BpmProcessInstanceStatus.NOT_START, items: [], fileUrls: [] }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="1200px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="出差事由" prop="reason">
        <ElInput v-model="formData.reason" type="textarea" :rows="2" placeholder="请输入出差事由" />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="9">
          <ElFormItem label="开始日期" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              type="datetime"
              value-format="x"
              placeholder="请选择开始日期"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="9">
          <ElFormItem label="结束日期" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              type="datetime"
              value-format="x"
              placeholder="请选择结束日期"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="6">
          <ElFormItem label="出差天数">
            <ElInput :model-value="days" placeholder="自动计算" disabled>
              <template #append>天</template>
            </ElInput>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="同行人" prop="companion">
            <ElInput v-model="formData.companion" placeholder="请输入同行人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="预计费用" prop="estimatedPrice">
            <ElInputNumber
              v-model="formData.estimatedPrice"
              placeholder="请输入预计费用"
              :min="0"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" type="textarea" :rows="2" placeholder="请输入备注" />
      </ElFormItem>
      <!-- TODO DONE @AI：OA 附件上传统一使用 UploadFile 默认格式。 -->
      <ElFormItem label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" :show-description="false" />
      </ElFormItem>

      <div class="mb-12px mt-20px flex items-center justify-between">
        <span class="font-bold">行程明细</span>
        <ElButton type="primary" plain @click="addItem">添加行程</ElButton>
      </div>
      <ElTable :data="formData.items" border>
        <ElTableColumn type="index" label="序号" width="60" align="center" />
        <ElTableColumn label="出发城市" min-width="180">
          <template #default="{ row }">
            <AreaCascader
              v-model="row.departureAreaId"
              check-strictly
              placeholder="请选择出发城市"
              class="!w-full"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="到达城市" min-width="180">
          <template #default="{ row }">
            <AreaCascader
              v-model="row.arrivalAreaId"
              check-strictly
              placeholder="请选择到达城市"
              class="!w-full"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="开始日期" min-width="160">
          <template #default="{ row }">
            <ElDatePicker
              v-model="row.startTime"
              type="date"
              value-format="x"
              placeholder="请选择开始日期"
              class="!w-full"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="结束日期" min-width="160">
          <template #default="{ row }">
            <ElDatePicker
              v-model="row.endTime"
              type="date"
              value-format="x"
              placeholder="请选择结束日期"
              class="!w-full"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="交通方式" min-width="140">
          <template #default="{ row }">
            <ElSelect v-model="row.transportType" clearable placeholder="请选择交通方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.OA_TRANSPORT_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </template>
        </ElTableColumn>
        <ElTableColumn label="备注" min-width="180">
          <template #default="{ row }">
            <ElInput v-model="row.remark" placeholder="请输入备注" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="75" fixed="right">
          <template #default="{ $index }">
            <ElButton link type="danger" @click="deleteItem($index)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElForm>
    <template #footer>
      <ElButton
        v-hasPermi="['oa:travel-apply:save']"
        :disabled="formLoading"
        type="primary"
        @click="submitForm"
      >
        保 存
      </ElButton>
      <ElButton :disabled="formLoading" @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
