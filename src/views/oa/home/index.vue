<!-- OA 工作台 -->
<script setup lang="ts">
import { checkPermi } from '@/utils/permission'

import OaHomeAttendance from './modules/oa-home-attendance.vue'
import OaHomeContactCount from './modules/oa-home-contact-count.vue'
import OaHomeDiscussionCount from './modules/oa-home-discussion-count.vue'
import OaHomeTaskCount from './modules/oa-home-task-count.vue'
import OaHomeAnnouncement from './modules/oa-home-announcement.vue'
import OaHomePlan from './modules/oa-home-plan.vue'
import OaHomeTaskStatistics from './modules/oa-home-task-statistics.vue'
import OaHomeCalendar from './modules/oa-home-calendar.vue'
import OaHomeNote from './modules/oa-home-note.vue'

defineOptions({ name: 'OaHome' })
</script>

<template>
  <doc-alert title="OA 手册（功能开启）" url="https://doc.iocoder.cn/oa/build/" />
  <div class="min-h-full">
    <!-- 各区块独立请求，首页仅负责布局 -->
    <div class="grid grid-cols-1 gap-16px md:grid-cols-2 xl:grid-cols-4">
      <OaHomeAttendance />
      <OaHomeContactCount v-if="checkPermi(['oa:contact:query'])" />
      <OaHomeDiscussionCount v-if="checkPermi(['oa:discussion:query'])" />
      <OaHomeTaskCount />
    </div>
    <el-row :gutter="16" class="mt-16px">
      <el-col :lg="16" :md="24">
        <OaHomeAnnouncement v-if="checkPermi(['oa:announcement:query'])" class="mb-16px" />
        <OaHomePlan v-if="checkPermi(['oa:plan:query'])" />
      </el-col>
      <el-col :lg="8" :md="24" class="lt-lg:mt-16px">
        <OaHomeTaskStatistics />
        <OaHomeCalendar v-if="checkPermi(['oa:schedule:query'])" class="mt-16px" />
        <OaHomeNote v-if="checkPermi(['oa:note:query'])" class="mt-16px" />
      </el-col>
    </el-row>
  </div>
</template>
