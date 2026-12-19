<!-- 助力列表 -->
<script setup lang="ts">
import type { BargainHelpRespVO } from '@/api/mall/promotion/bargain/bargain-help'

import { getBargainHelpPage } from '@/api/mall/promotion/bargain/bargain-help'
import { fenToYuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BargainRecordListDialog' })

const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<BargainHelpRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  recordId: undefined
})
const queryFormRef = ref()

/** 打开弹窗 */
async function open(recordId: any) {
  dialogVisible.value = true
  queryParams.recordId = recordId
  handleReset()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBargainHelpPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="助力列表">
    <!-- 列表 -->
    <ContentWrap>
      <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
        <el-table-column label="用户编号" prop="userId" min-width="80px" />
        <el-table-column label="用户头像" prop="avatar" min-width="80px">
          <template #default="scope">
            <el-avatar :src="scope.row.avatar" />
          </template>
        </el-table-column>
        <el-table-column label="用户昵称" prop="nickname" min-width="100px" />
        <el-table-column
          label="砍价金额"
          prop="reducePrice"
          min-width="100px"
          :formatter="fenToYuanFormatter"
        />
        <el-table-column
          label="助力时间"
          align="center"
          prop="createTime"
          :formatter="dateTimeColumnFormatter"
          width="180px"
        />
      </el-table>
      <!-- 分页 -->
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="handleRefresh"
      />
    </ContentWrap>
  </Dialog>
</template>
