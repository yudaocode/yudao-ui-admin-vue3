<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import { promoteEmployee } from '@/api/hrm/employee'
import { HrmEmployeeChangeType } from '@/utils/constants'

import EmployeePositionChangeForm from './employee-position-change-form.vue'

defineOptions({ name: 'HrmEmployeePromoteForm' })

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
    title="办理晋升"
    :change-type="HrmEmployeeChangeType.PROMOTION"
    :submit-request="promoteEmployee"
    @success="emit('success')"
  />
</template>
