<!-- 问卷首页最近编辑 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

import { getSurveyHomeRecentList } from '@/api/survey/home'
import { DICT_TYPE, SurveyStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { getOpenTab } from '@/views/survey/utils'

import SurveyHomePanel from './panel.vue'

defineOptions({ name: 'SurveyHomeRecent' })
const emit = defineEmits<{ create: [] }>()

const { push } = useRouter()

const loading = ref(false)
const failed = ref(false)
const status = ref<number>(SurveyStatusEnum.DRAFT)
const list = ref<SurveyRespVO[]>([])

/** 加载最近编辑的问卷 */
async function loadList() {
  loading.value = true
  failed.value = false
  try {
    list.value = await getSurveyHomeRecentList(status.value)
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 打开问卷：草稿或不能查询答卷时进设计，其余进数据 */
function handleOpen(row: SurveyRespVO) {
  const tab = getOpenTab(row.status !== SurveyStatusEnum.DRAFT, checkPermi(['survey:answer:query']))
  return push({ name: 'SurveyDetail', query: { id: row.id, tab } })
}

/** 初始化 */
onMounted(loadList)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 从其它页面返回时刷新 */
onActivated(async () => {
  if (activated) {
    await loadList()
  }
  activated = true
})
</script>

<template>
  <SurveyHomePanel
    title="最近编辑"
    :loading="loading"
    :failed="failed"
    :empty="list.length === 0"
    empty-text="暂无问卷"
    @retry="loadList"
  >
    <template #extra>
      <ElRadioGroup v-model="status" size="small" @change="loadList">
        <ElRadioButton :value="SurveyStatusEnum.DRAFT">草稿</ElRadioButton>
        <ElRadioButton :value="SurveyStatusEnum.COLLECTING">收集中</ElRadioButton>
      </ElRadioGroup>
    </template>
    <template #empty>
      <ElButton
        v-hasPermi="['survey:survey:create']"
        type="primary"
        size="small"
        @click="emit('create')"
      >
        新建问卷
      </ElButton>
    </template>
    <ElTable :data="list" class="cursor-pointer" @row-click="handleOpen">
      <ElTableColumn label="问卷标题" prop="title" min-width="200" show-overflow-tooltip>
        <template #default="{ row }">
          <ElButton link type="primary" class="!max-w-full" @click.stop="handleOpen(row)">
            <span class="truncate">{{ row.title }}</span>
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.SURVEY_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="有效答卷" prop="answerCount" align="right" width="100" />
      <ElTableColumn label="更新时间" width="160">
        <template #default="{ row }">
          {{ formatDate(row.updateTime, 'YYYY-MM-DD HH:mm') }}
        </template>
      </ElTableColumn>
    </ElTable>
  </SurveyHomePanel>
</template>
