<script setup lang="ts">
import type { OaPlanRespVO } from '@/api/oa/plan'

import { getPlanPage } from '@/api/oa/plan'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE } from '@/utils/constants'

import OaHomePanel from './oa-home-panel.vue'

defineOptions({ name: 'OaHomePlan' })

const { push } = useRouter() // 路由跳转
const loading = ref(false) // 区块加载中
const loadError = ref(false) // 区块加载失败
const list = ref<OaPlanRespVO[]>([]) // 计划列表

/** 查询当前区块数据 */
async function getList() {
  if (loading.value) {
    return
  }
  loading.value = true
  loadError.value = false
  try {
    list.value = (await getPlanPage({ pageNo: 1, pageSize: 2 })).list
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
  <OaHomePanel title="工作计划" v-loading="loading">
    <template #actions>
      <ElButton link type="primary" @click="push('/oa/plan/list')">更多</ElButton>
    </template>
    <div v-if="loadError" class="mb-12px text-13px text-[var(--el-color-danger)]">
      加载失败，
      <ElButton link type="primary" @click="getList">重新加载</ElButton>
    </div>
    <ElTable :data="list" :show-overflow-tooltip="true">
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PLAN_TYPE" :value="scope.row.type ?? ''" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="计划标题" min-width="260">
        <template #default="scope">
          <ElButton link type="primary" @click="push('/oa/plan/list')">
            {{ scope.row.title }}
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.OA_PLAN_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        align="center"
        label="结束时间"
        prop="endTime"
        :formatter="dateTimeColumnFormatter"
        width="170"
      />
    </ElTable>
  </OaHomePanel>
</template>
