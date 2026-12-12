<script lang="ts" setup>
import type { PmsWorkItemActivityRespVO } from '@/api/pms/pm/workitem/activity'

import { getWorkItemActivityList } from '@/api/pms/pm/workitem/activity'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'PmsWorkItemActivity' })

const props = withDefaults(defineProps<{ workItemId: number; showTitle?: boolean }>(), {
  showTitle: true
})

const loading = ref(false)
const activityList = ref<PmsWorkItemActivityRespVO[]>([])

/** 加载工作项动态 */
async function loadActivityList() {
  loading.value = true
  try {
    activityList.value = await getWorkItemActivityList(props.workItemId)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(loadActivityList)

/** 暴露 getWorkItemActivityList，供外部刷新动态 */
defineExpose({ getWorkItemActivityList: loadActivityList })
</script>

<template>
  <el-divider v-if="showTitle" content-position="left">工作项动态</el-divider>
  <div v-loading="loading">
    <el-empty v-if="activityList.length === 0" :image-size="60" description="暂无动态" />
    <div v-else>
      <div
        v-for="activity in activityList"
        :key="activity.id"
        class="flex gap-10px border-b border-solid border-[var(--el-border-color-lighter)] py-10px last:border-b-0"
      >
        <el-avatar :size="32" :src="activity.operatorUserAvatar">
          {{ activity.operatorUserName?.slice(0, 1) }}
        </el-avatar>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-8px">
            <span>{{ activity.operatorUserName }}</span>
            <span class="text-12px text-[var(--el-text-color-secondary)]">
              {{ formatDateTime(activity.createTime) }}
            </span>
          </div>
          <div class="mt-4px text-13px text-[var(--el-text-color-regular)]">
            {{ activity.content }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
