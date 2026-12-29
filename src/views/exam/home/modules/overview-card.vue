<!-- 考试概览：指标卡片 -->
<script lang="ts" setup>
import type { ExamHomeRespVO } from '@/api/exam/home'

defineOptions({ name: 'ExamHomeOverviewCard' })

const props = defineProps<{
  home?: ExamHomeRespVO // 首页数据
  loading: boolean // 是否加载中
}>()
const emit = defineEmits<{ refresh: [] }>()

const router = useRouter()

const cards = computed(() => {
  const data = props.home
  return [
    {
      title: '进行中的考试',
      value: data?.ongoingExamCount,
      tip: `${data?.answeringCount ?? 0} 人正在答题`,
      icon: 'ep:timer',
      name: 'ExamExamination'
    },
    {
      title: '待阅卷',
      value: data?.markingCount,
      tip: data?.markingQueryAll ? '全部待阅答卷' : '我负责的待阅答卷',
      icon: 'ep:edit-pen',
      name: 'ExamMarkWorkbench'
    },
    {
      title: '启用试题',
      value: data?.questionCount,
      tip: `${data?.bankCount ?? 0} 个启用题库`,
      icon: 'ep:document',
      name: router.hasRoute('ExamQuestion') ? 'ExamQuestion' : 'ExamBank'
    },
    {
      title: '本月颁证',
      value: data?.monthCertificateCount,
      tip: `${data?.expiringCertificateCount ?? 0} 张 30 天内到期`,
      icon: 'ep:medal',
      name: 'ExamCertificate'
    }
  ].filter((card) => card.value !== undefined && card.value !== null)
}) // 指标卡片；没有权限的指标不展示

/** 跳转页面 */
function handleOpen(name: string) {
  if (router.hasRoute(name)) {
    void router.push({ name })
  }
}
</script>

<template>
  <ContentWrap title="考试概览">
    <template #header>
      <div class="flex flex-grow justify-end">
        <ElButton :loading="loading" @click="emit('refresh')">刷新</ElButton>
      </div>
    </template>
    <div class="flex min-h-100px flex-wrap gap-16px">
      <button
        v-for="card in cards"
        :key="card.title"
        class="home-card"
        type="button"
        @click="handleOpen(card.name)"
      >
        <Icon :icon="card.icon" :size="32" class="text-[var(--el-color-primary)]" />
        <span class="min-w-0 flex-1 text-left">
          <span class="block text-[var(--el-text-color-secondary)]">{{ card.title }}</span>
          <span class="block text-26px font-bold leading-36px">{{ card.value }}</span>
          <span class="block text-12px text-[var(--el-text-color-secondary)]">{{ card.tip }}</span>
        </span>
      </button>
    </div>
  </ContentWrap>
</template>

<style lang="scss" scoped>
.home-card {
  display: flex;
  flex: 1 1 240px;
  gap: 16px;
  align-items: center;
  padding: 16px;
  color: inherit;
  cursor: pointer;
  background-color: var(--el-fill-color-light);
  border: 1px solid transparent;
  border-radius: 6px;

  &:hover,
  &:focus-visible {
    border-color: var(--el-color-primary);
    outline: none;
  }
}
</style>
