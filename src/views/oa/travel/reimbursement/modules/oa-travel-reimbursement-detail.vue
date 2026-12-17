<script setup lang="ts">
import TravelReimbursementDetail from '../detail/index.vue'

defineOptions({ name: 'OaTravelReimbursementDetailDialog' })

const dialogVisible = ref(false) // 弹窗是否展示
const detailId = ref<number>() // 单据编号

/** 打开弹窗 */
function open(id: number) {
  detailId.value = id
  dialogVisible.value = true
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="差旅报销详情" width="1200px">
    <TravelReimbursementDetail v-if="dialogVisible && detailId" :key="detailId" :id="detailId" />
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
