<!-- 拼团成员列表 -->
<script lang="ts" setup>
import type { CombinationRecordPageItemRespVO } from '@/api/mall/promotion/combination/combination-record'

import { getCombinationRecordPage } from '@/api/mall/promotion/combination/combination-record'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'CombinationRecordListDialog' })

const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<CombinationRecordPageItemRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  headId: undefined
})

/** 打开弹窗 */
async function open(headId: any) {
  dialogVisible.value = true
  queryParams.headId = headId
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCombinationRecordPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="拼团列表" width="950">
    <!-- 列表 -->
    <ContentWrap>
      <ElTable v-loading="loading" :data="list">
        <ElTableColumn align="center" label="编号" prop="id" min-width="50" />
        <ElTableColumn align="center" label="头像" prop="avatar" min-width="80">
          <template #default="scope">
            <ElAvatar :src="scope.row.avatar" />
          </template>
        </ElTableColumn>
        <ElTableColumn align="center" label="昵称" prop="nickname" min-width="100" />
        <ElTableColumn align="center" label="开团团长" prop="headId" min-width="100">
          <template #default="{ row }: { row: CombinationRecordPageItemRespVO }">
            <ElTag> {{ row.headId === 0 ? '团长' : '团员' }} </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="参团时间"
          prop="createTime"
          width="180"
        />
        <ElTableColumn
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="结束时间"
          prop="endTime"
          width="180"
        />
        <ElTableColumn align="center" label="拼团状态" prop="status" min-width="150">
          <template #default="scope">
            <DictTag
              :type="DICT_TYPE.PROMOTION_COMBINATION_RECORD_STATUS"
              :value="scope.row.status"
            />
          </template>
        </ElTableColumn>
      </ElTable>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
  </Dialog>
</template>
