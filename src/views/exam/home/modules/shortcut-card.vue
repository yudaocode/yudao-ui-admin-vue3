<!-- 快捷入口 -->
<script lang="ts" setup>
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'ExamHomeShortcutCard' })

const router = useRouter()

const shortcuts = [
  { title: '新建题库', icon: 'ep:folder-add', name: 'ExamBank', permission: 'exam:bank:create' },
  { title: '新建试卷', icon: 'ep:tickets', name: 'ExamPaper', permission: 'exam:paper:create' },
  {
    title: '新建考试',
    icon: 'ep:calendar',
    name: 'ExamExamination',
    permission: 'exam:examination:create'
  },
  {
    title: '进入阅卷',
    icon: 'ep:edit-pen',
    name: 'ExamMarkWorkbench',
    permission: 'exam:mark:score'
  }
].filter((item) => checkPermi([item.permission]) && router.hasRoute(item.name)) // 没有权限的不展示
</script>

<template>
  <ContentWrap v-if="shortcuts.length > 0" title="快捷入口">
    <div class="flex flex-wrap gap-12px">
      <ElButton
        v-for="item in shortcuts"
        :key="item.title"
        class="!ml-0"
        @click="router.push({ name: item.name })"
      >
        <Icon :icon="item.icon" class="mr-5px" />
        {{ item.title }}
      </ElButton>
    </div>
  </ContentWrap>
</template>
