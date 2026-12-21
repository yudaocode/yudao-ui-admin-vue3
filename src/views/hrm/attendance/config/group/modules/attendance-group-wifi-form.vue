<!-- 考勤组打卡 WiFi 表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmAttendanceWifi } from '@/api/hrm/attendance/group'

defineOptions({ name: 'HrmAttendanceGroupWifiForm' })

const emit = defineEmits<{ confirm: [wifi: HrmAttendanceWifi] }>() // 定义组件事件

const macPattern = /^((([0-9a-f]{2}:){5})|(([0-9a-f]{2}-){5}))[0-9a-f]{2}$/i // MAC 地址格式
const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formData = ref<HrmAttendanceWifi>(createDefaultWifi()) // 表单数据
const formRules = reactive<FormRules>({
  ssid: [{ required: true, message: 'WiFi 名称不能为空', trigger: 'blur' }],
  mac: [
    { required: true, message: 'MAC 地址不能为空', trigger: 'blur' },
    { pattern: macPattern, message: 'MAC 地址格式不正确', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>() // 表单 Ref

/** 打开弹窗 */
function open(wifi?: HrmAttendanceWifi) {
  dialogVisible.value = true
  dialogTitle.value = wifi ? '编辑打卡 WiFi' : '新增打卡 WiFi'
  resetForm()
  if (wifi) {
    formData.value = { ...wifi }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 发送操作成功的事件
  emit('confirm', { ...formData.value })
  dialogVisible.value = false
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultWifi()
  formRef.value?.resetFields()
}

/** 创建默认打卡 WiFi */
function createDefaultWifi(): HrmAttendanceWifi {
  return {
    ssid: '',
    mac: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="560">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <ElFormItem label="WiFi 名称" prop="ssid">
        <ElInput v-model="formData.ssid" maxlength="50" placeholder="请输入 WiFi 名称" />
      </ElFormItem>
      <ElFormItem label="MAC 地址" prop="mac">
        <ElInput v-model="formData.mac" maxlength="17" placeholder="例如 00:11:22:33:44:55" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
