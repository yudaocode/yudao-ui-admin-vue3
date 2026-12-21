<script lang="ts" setup>
import type { MpMaterialRespVO } from '@/api/mp/material'

import { dateTimeColumnFormatter } from '@/utils/date'
import { WxVoicePlayer } from '@/views/mp/components/wx-voice-play'

const props = defineProps<{
  list: MpMaterialRespVO[]
  loading: boolean
}>()

const emit = defineEmits<{
  delete: [id: number]
}>()
</script>

<template>
  <ElTable :data="props.list" stripe border v-loading="props.loading" style="margin-top: 10px">
    <ElTableColumn label="编号" align="center" prop="mediaId" />
    <ElTableColumn label="文件名" align="center" prop="name" />
    <ElTableColumn label="语音" align="center">
      <template #default="scope">
        <WxVoicePlayer v-if="scope.row.url" :url="scope.row.url" />
      </template>
    </ElTableColumn>
    <ElTableColumn
      label="上传时间"
      align="center"
      prop="createTime"
      :formatter="dateTimeColumnFormatter"
      width="180"
    >
      <template #default="scope">
        <span>{{ scope.row.createTime }}</span>
      </template>
    </ElTableColumn>
    <ElTableColumn label="操作" align="center" class-name="small-padding fixed-width">
      <template #default="scope">
        <ElButton type="primary" link @click="emit('delete', scope.row.id)">
          <Icon icon="ep:download" />下载
        </ElButton>
        <ElButton
          type="primary"
          link
          @click="emit('delete', scope.row.id)"
          v-hasPermi="['mp:material:delete']"
        >
          <Icon icon="ep:delete" />删除
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
