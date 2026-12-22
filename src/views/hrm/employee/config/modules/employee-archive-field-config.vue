<script lang="ts" setup>
import type { HrmEmployeeFieldConfigRespVO } from '@/api/hrm/employee/config'
import {
  getEmployeeArchiveFieldConfigList,
  saveEmployeeArchiveFieldConfig
} from '@/api/hrm/employee/config'

defineOptions({ name: 'HrmEmployeeArchiveFieldConfig' })

const message = useMessage() // 消息弹窗
const { t } = useI18n()
const loading = ref(true) // 列表的加载中
const list = ref<HrmEmployeeFieldConfigRespVO[]>([]) // 列表的数据

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getEmployeeArchiveFieldConfigList()
  } finally {
    loading.value = false
  }
}

/** 切换显示状态 */
function handleVisibleChange(field: HrmEmployeeFieldConfigRespVO) {
  if (!field.visible) {
    field.editable = false
  }
}

/** 切换编辑状态 */
function handleEditableChange(field: HrmEmployeeFieldConfigRespVO) {
  if (field.editable) {
    field.visible = true
  }
}

/** 保存字段配置 */
async function submitForm() {
  // 提交请求
  await saveEmployeeArchiveFieldConfig({
    fields: list.value.map(({ name, visible, editable }) => ({ name, visible, editable }))
  })
  message.success(t('common.saveSuccess'))
  await handleRefresh()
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
    <ElTableColumn label="员工是否可见" align="center" width="160">
      <template #default="scope">
        <ElSwitch
          v-model="scope.row.visible"
          :disabled="scope.row.visibleLocked"
          @change="handleVisibleChange(scope.row)"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn label="员工是否可编辑" align="center" width="160">
      <template #default="scope">
        <ElSwitch
          v-model="scope.row.editable"
          :disabled="!scope.row.visible || scope.row.editableLocked"
          @change="handleEditableChange(scope.row)"
        />
      </template>
    </ElTableColumn>
  </ElTable>
</template>
