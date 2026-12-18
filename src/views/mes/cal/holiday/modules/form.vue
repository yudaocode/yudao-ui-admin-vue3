<!-- 假期设置表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import { getHolidayByDay, saveHoliday } from '@/api/mes/cal/holiday'
import { DICT_TYPE, HolidayType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'HolidayForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const dayDisplay = ref('') // 日期展示文本（yyyy-MM-dd）
const defaultData = {
  day: undefined as number | undefined, // 提交给后端的时间戳
  type: HolidayType.WORKDAY as number, // 默认工作日
  remark: '' as string
}
const formData = ref({ ...defaultData })
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '请选择类型', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(day: string) {
  dialogVisible.value = true
  resetForm()
  dayDisplay.value = day
  formData.value.day = new Date(day + ' 00:00:00').getTime()
  formLoading.value = true
  // 修改时，设置数据
  try {
    const data = await getHolidayByDay(formatDateTime(formData.value.day as any))
    if (data) {
      formData.value.type = data.type ?? HolidayType.WORKDAY
      formData.value.remark = data.remark ?? ''
    }
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await saveHoliday(formData.value as any)
    message.success('设置成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  dayDisplay.value = ''
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="假期设置" v-model="dialogVisible" width="400px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="80px"
      v-loading="formLoading"
    >
      <el-form-item label="日期" prop="day">
        <el-input :model-value="dayDisplay" readonly />
      </el-form-item>
      <el-form-item label="类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.MES_CAL_HOLIDAY_TYPE)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" type="textarea" :rows="3" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
