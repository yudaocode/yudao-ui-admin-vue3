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
      <el-table v-loading="loading" :data="list">
        <el-table-column align="center" label="编号" prop="id" min-width="50" />
        <el-table-column align="center" label="头像" prop="avatar" min-width="80">
          <template #default="scope">
            <el-avatar :src="scope.row.avatar" />
          </template>
        </el-table-column>
        <el-table-column align="center" label="昵称" prop="nickname" min-width="100" />
        <el-table-column align="center" label="开团团长" prop="headId" min-width="100">
          <template #default="{ row }: { row: CombinationRecordPageItemRespVO }">
            <el-tag> {{ row.headId === 0 ? '团长' : '团员' }} </el-tag>
          </template>
        </el-table-column>
        <el-table-column
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="参团时间"
          prop="createTime"
          width="180"
        />
        <el-table-column
          :formatter="dateTimeColumnFormatter"
          align="center"
          label="结束时间"
          prop="endTime"
          width="180"
        />
        <el-table-column align="center" label="拼团状态" prop="status" min-width="150">
          <template #default="scope">
            <DictTag
              :type="DICT_TYPE.PROMOTION_COMBINATION_RECORD_STATUS"
              :value="scope.row.status"
            />
          </template>
        </el-table-column>
      </el-table>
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
