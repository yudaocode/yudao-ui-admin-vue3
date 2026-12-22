<script lang="ts" setup>
import type { HrmRecruitCandidateRespVO } from '@/api/hrm/recruit/candidate'
import { getFileNameFromUrl } from '@/utils/file'
import { downloadFileFromUrl } from '@/utils/download'
import { openSafeUrl } from '@/utils/url'

defineOptions({ name: 'HrmRecruitCandidateMaterialFiles' })

defineProps<{
  candidate: Partial<HrmRecruitCandidateRespVO>
}>()

/** 下载材料附件 */
function handleDownload(url: string) {
  downloadFileFromUrl({ source: url, fileName: getFileNameFromUrl(url) })
}
</script>

<template>
  <ContentWrap>
    <!-- 列表 -->
    <ElTable
      :data="candidate.resumeUrls || []"
      :show-header="false"
      :stripe="true"
      empty-text="暂无材料附件"
    >
      <ElTableColumn min-width="500">
        <template #default="scope">
          {{ getFileNameFromUrl(scope.row) }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="openSafeUrl(scope.row)">预览</ElButton>
          <ElButton link type="primary" @click="handleDownload(scope.row)">下载</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>
</template>
