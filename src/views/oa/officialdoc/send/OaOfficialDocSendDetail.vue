<template>
  <Dialog v-model="dialogVisible" title="公文发文详情" width="1000px">
    <OfficialDocSendDetail v-if="dialogVisible && detailId" :key="detailId" :id="detailId" />
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import OfficialDocSendDetail from './detail/index.vue'

defineOptions({ name: 'OaOfficialDocSendDetail' })

const dialogVisible = ref(false) // 弹窗是否展示
const detailId = ref<number>() // 发文编号

/** 打开弹窗 */
function open(id: number) {
  detailId.value = id
  dialogVisible.value = true
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>
