<!-- 某个记录的操作日志列表，目前主要用于 CRM 客户、商机等详情界面 -->
<script lang="ts" setup>
import type { OperateLogProps } from './types'

import { formatDateTime } from '@/utils/date'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel, getDictObj } from '@/utils/dict'
import { ElTag } from 'element-plus'

defineOptions({ name: 'OperateLog' })

withDefaults(defineProps<OperateLogProps>(), {
  loading: false,
  logList: () => []
})

/** 获得 userType 颜色 */
const getUserTypeColor = (type: number) => {
  const dict = getDictObj(DICT_TYPE.USER_TYPE, type)
  switch (dict?.colorType) {
    case 'success':
      return '#67C23A'
    case 'info':
      return '#909399'
    case 'warning':
      return '#E6A23C'
    case 'danger':
      return '#F56C6C'
  }
  return '#409EFF'
}
</script>

<template>
  <div class="pt-20px">
    <el-timeline v-if="logList.length > 0">
      <el-timeline-item v-for="log in logList" :key="log.id" class="!pb-12px">
        <template #dot>
          <span
            :style="{ backgroundColor: getUserTypeColor(log.userType) }"
            class="-ml-2px -mt-1px h-20px w-20px flex items-center justify-center rounded-full text-10px text-white"
          >
            {{ getDictLabel(DICT_TYPE.USER_TYPE, log.userType)[0] }}
          </span>
        </template>
        <!-- 窄屏（< sm）明细换到第二行占满宽度，其余宽度三列不换行 -->
        <div
          class="ml-8px flex flex-wrap items-start gap-x-8px gap-y-4px leading-24px sm:flex-nowrap"
        >
          <span class="w-140px shrink-0 text-13px text-[var(--el-text-color-secondary)]">
            {{ formatDateTime(log.createTime) }}
          </span>
          <el-tag
            :title="log.userName"
            class="operate-log-user max-w-[min(160px,calc(100%_-_148px))] shrink-0"
            type="success"
          >
            {{ log.userName }}
          </el-tag>
          <span class="min-w-0 basis-full [overflow-wrap:anywhere] sm:flex-1 sm:basis-0">
            {{ log.action }}
          </span>
        </div>
      </el-timeline-item>
    </el-timeline>
    <el-empty v-else-if="!loading" :image-size="80" description="暂无操作日志" />
  </div>
</template>

<style lang="scss" scoped>
// 超长昵称省略，完整内容见 title
.operate-log-user :deep(.el-tag__content) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
