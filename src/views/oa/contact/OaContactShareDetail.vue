<script setup lang="ts">
import type { OaContactRespVO } from '@/api/oa/contact'
import { getContact } from '@/api/oa/contact'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'OaContactShareDetail' })

const dialogVisible = ref(false) // 弹窗是否显示
const dialogTitle = ref('共享接收人') // 弹窗标题
const loading = ref(false) // 共享明细加载中
const detailData = ref<OaContactRespVO>() // 联系人共享明细

/** 打开共享接收人明细 */
async function open(id: number, name: string) {
  dialogVisible.value = true
  dialogTitle.value = name + ' · 共享接收人'
  detailData.value = undefined
  loading.value = true
  try {
    detailData.value = await getContact(id)
  } finally {
    loading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="760px">
    <ElTable :data="detailData?.shares || []" v-loading="loading" border>
      <ElTableColumn label="共享接收人" min-width="160">
        <template #default="shareScope">
          <div class="flex items-center gap-8px">
            <ElAvatar :src="shareScope.row.userAvatar" :size="26" />
            <span>{{ shareScope.row.userName }}</span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="接收人分类" prop="categoryName" min-width="140">
        <template #default="shareScope">{{ shareScope.row.categoryName || '未分类' }}</template>
      </ElTableColumn>
      <ElTableColumn label="处理状态" width="100">
        <template #default="shareScope">
          <ElTag :type="shareScope.row.handleStatus ? 'success' : 'warning'">
            {{ shareScope.row.handleStatus ? '已处理' : '待处理' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="共享人" prop="creatorName" width="120" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        label="共享时间"
        prop="createTime"
        width="180"
      />
    </ElTable>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
