<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { demoteEmployee } from '@/api/hrm/employee'
import { HrmEmployeeChangeType } from '@/utils/constants'

import EmployeePositionChangeForm from './employee-position-change-form.vue'

defineOptions({ name: 'HrmEmployeeDemoteForm' })

const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调

const formRef = ref<InstanceType<typeof EmployeePositionChangeForm>>() // 表单 Ref

/** 打开弹窗 */
function open(employee: HrmEmployeeRespVO) {
  formRef.value?.open(employee)
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <EmployeePositionChangeForm
    ref="formRef"
    title="办理降级"
    :change-type="HrmEmployeeChangeType.DEMOTION"
    :submit-request="demoteEmployee"
    @success="emit('success')"
  />
</template>
