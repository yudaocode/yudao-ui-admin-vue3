<script lang="ts" setup>
import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import {
  getEmployeeCreateFieldConfigList,
  saveEmployeeCreateFieldConfig
} from '@/api/hrm/employee/config'
import { HrmEmployeeEntryStatus } from '@/utils/constants'

defineOptions({ name: 'HrmEmployeeCreateFieldConfig' })

type EmployeeCreateFieldConfigVO = HrmEmployeeFieldConfigRespVO & {
  activeVisible: boolean
  activeVisibleLocked: boolean
  pendingEntryVisible: boolean
  pendingEntryVisibleLocked: boolean
}

const message = useMessage() // 消息弹窗
const { t } = useI18n()
const loading = ref(true) // 列表的加载中
const list = ref<EmployeeCreateFieldConfigVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const [activeFields, pendingEntryFields] = await Promise.all([
      getEmployeeCreateFieldConfigList(HrmEmployeeEntryStatus.ACTIVE),
      getEmployeeCreateFieldConfigList(HrmEmployeeEntryStatus.PENDING_ENTRY)
    ])
    const pendingEntryFieldMap = new Map(pendingEntryFields.map((field) => [field.name, field]))
    list.value = activeFields.map((field) => {
      const pendingEntryField = pendingEntryFieldMap.get(field.name)
      return {
        ...field,
        activeVisible: field.visible,
        activeVisibleLocked: field.visibleLocked,
        pendingEntryVisible: pendingEntryField!.visible,
        pendingEntryVisibleLocked: pendingEntryField!.visibleLocked
      }
    })
  } finally {
    loading.value = false
  }
}

/** 保存字段配置 */
async function submitForm() {
  // 两组配置写同一张表，依次保存避免并发替换互相加锁；前一组失败时不再保存后一组
  await saveEmployeeCreateFieldConfig({
    entryStatus: HrmEmployeeEntryStatus.ACTIVE,
    fields: getVisibleFields('activeVisible')
  })
  await saveEmployeeCreateFieldConfig({
    entryStatus: HrmEmployeeEntryStatus.PENDING_ENTRY,
    fields: getVisibleFields('pendingEntryVisible')
  })
  message.success(t('common.saveSuccess'))
  await handleRefresh()
}

/** 转换字段显示配置 */
function getVisibleFields(field: 'activeVisible' | 'pendingEntryVisible') {
  return list.value.map((item) => ({ name: item.name, visible: item[field] }))
}

/** 初始化 */
onMounted(handleRefresh)

defineExpose({ submitForm })
</script>

<template>
  <!-- 列表 -->
  <ElTable v-loading="loading" :data="list" border>
    <ElTableColumn label="字段分组" prop="groupName" width="180" />
    <ElTableColumn label="字段名称" prop="title" min-width="220" />
    <ElTableColumn label="新建在职员工" align="center" width="180">
      <template #default="scope">
        <ElSwitch v-model="scope.row.activeVisible" :disabled="scope.row.activeVisibleLocked" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="新建待入职员工" align="center" width="180">
      <template #default="scope">
        <ElSwitch
          v-model="scope.row.pendingEntryVisible"
          :disabled="scope.row.pendingEntryVisibleLocked"
        />
      </template>
    </ElTableColumn>
  </ElTable>
</template>
