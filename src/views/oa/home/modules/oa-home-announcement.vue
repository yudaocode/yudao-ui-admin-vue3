<script setup lang="ts">
import type { OaAnnouncementRespVO } from '@/api/oa/announcement'

import { OaAnnouncementDetail } from '@/views/oa/announcement/components'
import { getReceivedAnnouncementPage } from '@/api/oa/announcement'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE } from '@/utils/constants'

import OaHomePanel from './oa-home-panel.vue'

defineOptions({ name: 'OaHomeAnnouncement' })

const { push } = useRouter()
const loading = ref(false) // 区块加载中
const loadError = ref(false)
const list = ref<OaAnnouncementRespVO[]>([])

const detailRef = ref<InstanceType<typeof OaAnnouncementDetail>>()

/** 详情读取成功后同步当前列表的阅读状态 */
function handleRead(id: number) {
  const announcement = list.value.find((item) => item.id === id)
  if (announcement) {
    announcement.readStatus = true
  }
}

/** 查询当前区块数据 */
async function getList() {
  if (loading.value) {
    return
  }
  loading.value = true
  loadError.value = false
  try {
    list.value = (await getReceivedAnnouncementPage({ pageNo: 1, pageSize: 5 })).list
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <OaHomePanel title="公告通知" v-loading="loading">
    <template #actions>
      <ElButton link type="primary" @click="push('/oa/announcement/my')">更多</ElButton>
    </template>
    <div v-if="loadError" class="mb-12px text-13px text-[var(--el-color-danger)]">
      加载失败，
      <ElButton link type="primary" @click="getList">重新加载</ElButton>
    </div>
    <ElTable :data="list" :show-header="true" :show-overflow-tooltip="true">
      <ElTableColumn label="发布部门" min-width="130" prop="publisherDeptName" />
      <ElTableColumn align="center" label="优先级" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PRIORITY" :value="scope.row.priority ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="标题" min-width="240">
        <template #default="scope">
          <ElButton link type="primary" @click="detailRef?.open(scope.row.id, true)">
            {{ scope.row.title }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="scope">
          <ElTag :type="scope.row.readStatus ? 'info' : 'danger'">
            {{ scope.row.readStatus ? '已读' : '未读' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="发布时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="170"
      />
    </ElTable>
    <OaAnnouncementDetail ref="detailRef" @read="handleRead" />
  </OaHomePanel>
</template>
