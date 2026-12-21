<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaScheduleRespVO } from '@/api/oa/schedule'
import { DICT_TYPE, OA_PRIORITY, OA_SCHEDULE_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { createSchedule, getSchedule, updateSchedule } from '@/api/oa/schedule'
import { UserDialogSelect } from '@/views/system/user/components'

defineOptions({ name: 'OaScheduleForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaScheduleRespVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '日程类型不能为空', trigger: 'change' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }],
  title: [{ required: true, message: '日程标题不能为空', trigger: 'blur' }],
  startTime: [{ required: true, message: '开始时间不能为空', trigger: 'change' }],
  endTime: [{ required: true, message: '结束时间不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = id ? '修改日程' : '新增日程'
  resetForm()

  // 修改时，加载日程详情
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSchedule(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (formLoading.value) {
    return
  }
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 校验日程时间
  if (Number(formData.value.endTime) <= Number(formData.value.startTime)) {
    message.error('结束时间必须晚于开始时间')
    return
  }

  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createSchedule(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateSchedule(formData.value)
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
function resetForm() {
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 创建日程默认表单数据 */
function createDefaultFormData(): OaScheduleRespVO {
  return {
    type: OA_SCHEDULE_TYPE.REMINDER,
    priority: OA_PRIORITY.NORMAL,
    title: '',
    description: '',
    startTime: undefined,
    endTime: undefined,
    remind: false,
    participantUserIds: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="720px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <!-- 基础信息 -->
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="日程类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择日程类型" class="w-full">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_SCHEDULE_TYPE)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="优先级" prop="priority">
            <ElSelect v-model="formData.priority" placeholder="请选择优先级" class="w-full">
              <ElOption
                v-for="item in getIntDictOptions(DICT_TYPE.OA_PRIORITY)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="日程标题" prop="title">
        <ElInput
          v-model="formData.title"
          placeholder="请输入日程标题"
          maxlength="255"
          show-word-limit
        />
      </ElFormItem>
      <!-- 日程时间 -->
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              type="datetime"
              value-format="x"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="结束时间" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              type="datetime"
              value-format="x"
              class="!w-full"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 参与和提醒 -->
      <ElFormItem label="参与人">
        <UserDialogSelect
          v-model="formData.participantUserIds"
          multiple
          placeholder="请选择参与人"
        />
      </ElFormItem>
      <ElFormItem label="日程提醒" prop="remind">
        <ElSwitch v-model="formData.remind" />
      </ElFormItem>
      <ElFormItem label="日程描述">
        <ElInput
          v-model="formData.description"
          placeholder="请输入日程描述"
          type="textarea"
          :rows="4"
          maxlength="1000"
        />
      </ElFormItem>
    </ElForm>
    <!-- 表单操作 -->
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
