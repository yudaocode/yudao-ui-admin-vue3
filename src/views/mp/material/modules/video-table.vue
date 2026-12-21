<script lang="ts" setup>
import type { MpMaterialRespVO } from '@/api/mp/material'

import { dateTimeColumnFormatter } from '@/utils/date'
import { openSafeUrl } from '@/utils/url'
import { WxVideoPlayer } from '@/views/mp/components/wx-video-play'

const props = defineProps<{
  list: MpMaterialRespVO[]
  loading: boolean
}>()

const emit = defineEmits<{
  delete: [id: number]
  download: [url: string]
}>()

/** 下载视频 */
function handleDownload(url: string) {
  openSafeUrl(url)
}
</script>

<template>
  <ElTable :data="props.list" stripe border v-loading="props.loading" style="margin-top: 10px">
    <ElTableColumn label="编号" align="center" prop="mediaId" />
    <ElTableColumn label="文件名" align="center" prop="name" />
    <ElTableColumn label="标题" align="center" prop="title" />
    <ElTableColumn label="介绍" align="center" prop="introduction" />
    <ElTableColumn label="视频" align="center">
      <template #default="scope">
        <WxVideoPlayer v-if="scope.row.url" :url="scope.row.url" />
      </template>
    </ElTableColumn>
    <ElTableColumn
      label="上传时间"
      align="center"
      :formatter="dateTimeColumnFormatter"
      prop="createTime"
      width="180"
    >
      <template #default="scope">
        <span>{{ scope.row.createTime }}</span>
      </template>
    </ElTableColumn>
    <ElTableColumn label="操作" align="center" fixed="right">
      <template #default="scope">
        <ElButton type="primary" link @click="handleDownload(scope.row.url)">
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
