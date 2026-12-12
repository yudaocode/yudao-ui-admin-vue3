<!-- 项目协作配置 -->
<script lang="ts" setup>
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'
import { PmsWorkItemConfigurationOptions } from '@/views/pms/pm/utils/constants'
import { WorkItemStatusList } from '@/views/pms/pm/workitem/status/components'

defineOptions({ name: 'PmsProjectCollaborationConfig' })

const props = defineProps<{ projectId: number; projectType: number }>()

const statusListRef = ref<InstanceType<typeof WorkItemStatusList>>()
const configurationList = computed(() =>
  PmsWorkItemConfigurationOptions.filter((option) =>
    option.projectTypes.some((projectType) => projectType === props.projectType)
  ).map((option) => ({
    ...option,
    name: getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, option.type),
    projectTypeName: option.projectTypes
      .map((projectType) => getDictLabel(DICT_TYPE.PMS_PROJECT_TYPE, projectType))
      .join('、')
  }))
) // 当前项目可配置的事项类型
</script>

<template>
  <div>
    <el-table :data="configurationList">
      <el-table-column label="事项类型" prop="name" width="180" />
      <el-table-column label="适用项目" prop="projectTypeName" min-width="220" />
      <el-table-column label="说明" prop="description" min-width="360" />
      <el-table-column align="center" fixed="right" label="操作" width="120">
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:pm:work-item:update']"
            link
            type="primary"
            @click="statusListRef?.open(projectId, scope.row.type)"
          >
            状态设置
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <WorkItemStatusList ref="statusListRef" />
  </div>
</template>
