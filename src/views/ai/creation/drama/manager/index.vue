<!-- AI 短剧制作管理：项目、生成任务 -->
<script setup lang="ts">
import ProjectList from './modules/project-list.vue'
import TaskList from './modules/task-list.vue'

defineOptions({ name: 'AiDramaManager' })

const activeTab = ref('project')
</script>

<template>
  <DocAlert title="AI 短剧制作" url="https://doc.iocoder.cn/ai/drama/" />

  <ContentWrap>
    <ElTabs v-model="activeTab">
      <ElTabPane label="项目管理" name="project" />
      <ElTabPane label="生成任务" name="task" />
    </ElTabs>
  </ContentWrap>
  <ProjectList v-if="activeTab === 'project'" />
  <TaskList v-else />
</template>
