<script setup lang="ts">
import type { OaAttendanceRespVO, OaAttendanceUpdateReqVO } from '@/api/oa/attendance'
import type { FormInstance, FormRules } from 'element-plus'
import { formatDateTime } from '@/utils/date'
import { DICT_TYPE, OA_ATTENDANCE_STATUS, OA_ATTENDANCE_TYPE } from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { getAttendance, updateAttendance } from '@/api/oa/attendance'

defineOptions({ name: 'OaAttendanceForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const detailData = ref<OaAttendanceRespVO>() // 考勤详情，用于展示只读项和过滤可选状态
const defaultData: OaAttendanceUpdateReqVO = {
  id: 0,
  status: OA_ATTENDANCE_STATUS.NORMAL
}
const formData = ref<OaAttendanceUpdateReqVO>({ ...defaultData })
const formRules = reactive<FormRules>({
  status: [{ required: true, message: '考勤状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>() // 表单 Ref

const statusOptions = computed(() => {
  const allowedStatusValues: number[] =
    {
      [OA_ATTENDANCE_TYPE.CLOCK_IN]: [OA_ATTENDANCE_STATUS.NORMAL, OA_ATTENDANCE_STATUS.LATE],
      [OA_ATTENDANCE_TYPE.CLOCK_OUT]: [OA_ATTENDANCE_STATUS.NORMAL, OA_ATTENDANCE_STATUS.EARLY],
      [OA_ATTENDANCE_TYPE.LEAVE]: [OA_ATTENDANCE_STATUS.LEAVE],
      [OA_ATTENDANCE_TYPE.TRAVEL]: [OA_ATTENDANCE_STATUS.TRAVEL]
    }[detailData.value?.type ?? OA_ATTENDANCE_TYPE.CLOCK_IN] ?? []
  return getIntDictOptions(DICT_TYPE.OA_ATTENDANCE_STATUS).filter((item) =>
    allowedStatusValues.includes(item.value)
  )
}) // 根据考勤类型过滤可选状态，详情加载前按上班打卡处理

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  formLoading.value = true
  try {
    const data = await getAttendance(id)
    detailData.value = data
    formData.value = { id: data.id, status: data.status, remark: data.remark }
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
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
    await updateAttendance(formData.value)
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  detailData.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改考勤记录">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="员工">
        <ElInput :model-value="detailData?.userName" disabled />
      </ElFormItem>
      <ElFormItem label="考勤类型">
        <ElInput
          :model-value="getDictLabel(DICT_TYPE.OA_ATTENDANCE_TYPE, detailData?.type)"
          disabled
        />
      </ElFormItem>
      <ElFormItem label="考勤时间">
        <ElInput :model-value="formatDateTime(detailData?.attendanceTime)" disabled />
      </ElFormItem>
      <ElFormItem label="考勤状态" prop="status">
        <ElSelect v-model="formData.status" placeholder="请选择考勤状态" class="!w-1/1">
          <ElOption
            v-for="item in statusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          maxlength="500"
          show-word-limit
          placeholder="请输入备注"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
