<script setup lang="ts">
import type { OaSealRespVO } from '@/api/oa/seal'
import { getSeal } from '@/api/oa/seal'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'OaSealDetail' })

const dialogVisible = ref(false) // 弹窗是否展示
const detailLoading = ref(false) // 详情的加载中
const detailData = ref<Partial<OaSealRespVO>>({}) // 详情数据

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  // 加载印章详情
  detailLoading.value = true
  detailData.value = {}
  try {
    detailData.value = await getSeal(id)
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="印章详情" width="900px">
    <!-- 印章信息 -->
    <ElDescriptions v-loading="detailLoading" :column="2" border>
      <ElDescriptionsItem label="所属部门" :span="2">
        {{ detailData.deptName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="印章编号">{{ detailData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="印章名称">{{ detailData.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="保管人">{{ detailData.keeperName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="保管部门">{{ detailData.keeperDeptName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="购买时间">
        {{ detailData.purchaseTime ? formatDateTime(detailData.purchaseTime) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="启用时间">
        {{ detailData.enableTime ? formatDateTime(detailData.enableTime) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="停用时间">
        {{ detailData.disableTime ? formatDateTime(detailData.disableTime) : '' }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <DictTag :type="DICT_TYPE.OA_SEAL_STATUS" :value="detailData.status ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="类型">
        <DictTag :type="DICT_TYPE.OA_SEAL_TYPE" :value="detailData.type ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="分类">
        <DictTag :type="DICT_TYPE.OA_SEAL_CATEGORY" :value="detailData.category ?? ''" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="照片">
        <ElImage
          v-if="detailData.picUrl"
          :src="detailData.picUrl"
          :preview-src-list="[detailData.picUrl]"
          preview-teleported
          class="h-100px w-100px"
          fit="contain"
        />
      </ElDescriptionsItem>
    </ElDescriptions>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
