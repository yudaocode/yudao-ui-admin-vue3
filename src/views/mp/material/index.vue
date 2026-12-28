<!-- 公众号素材列表页 -->
<script lang="ts" setup>
import type { MpMaterialPageReqVO, MpMaterialRespVO } from '@/api/mp/material'

import { deletePermanentMaterial, getMaterialPage } from '@/api/mp/material'
import { MpAccountSelect } from '@/views/mp/account/components'

import ImageTable from './modules/image-table.vue'
import { UploadType } from './modules/upload'
import UploadFile from './modules/upload-file.vue'
import UploadVideo from './modules/upload-video.vue'
import VideoTable from './modules/video-table.vue'
import VoiceTable from './modules/voice-table.vue'

defineOptions({ name: 'MpMaterial' })

const message = useMessage()

const type = ref<UploadType>(UploadType.Image) // 素材类型，即选中的 tab
const loading = ref(false)
const list = ref<MpMaterialRespVO[]>([])
const total = ref(0)

const accountId = ref(-1)
provide('accountId', accountId)

const queryParams = reactive<MpMaterialPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountId: -1,
  permanent: true
})
const showCreateVideo = ref(false)

/** 切换公众号 */
function onAccountChanged(id: number) {
  accountId.value = id
  queryParams.accountId = id
  queryParams.pageNo = 1
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMaterialPage({
      ...queryParams,
      type: type.value
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  if (queryParams.accountId === -1) {
    return // 未选中公众号时不查询
  }
  queryParams.pageNo = 1
  handleRefresh()
}

/** 切换素材类型 */
function onTabChange() {
  // 提前清空数据，避免 tab 切换后显示垃圾数据
  list.value = []
  total.value = 0
  // 从第一页开始查询
  handleQuery()
}

/** 删除素材 */
async function handleDelete(id: number) {
  try {
    await message.confirm('此操作将永久删除该文件, 是否继续?')
  } catch {
    return
  }
  await deletePermanentMaterial(id)
  message.alertSuccess('删除成功')
}
</script>

<template>
  <DocAlert title="公众号素材" url="https://doc.iocoder.cn/mp/material/" />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm class="-mb-15px" :inline="true" label-width="68px">
      <ElFormItem label="公众号" prop="accountId">
        <MpAccountSelect auto-select @change="onAccountChanged" />
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <ContentWrap>
    <ElTabs v-model="type" @tab-change="onTabChange">
      <!-- tab 1：图片  -->
      <ElTabPane :name="UploadType.Image">
        <template #label>
          <ElRow align="middle"> <Icon icon="ep:picture" />图片 </ElRow>
        </template>
        <UploadFile
          v-hasPermi="['mp:material:upload-permanent']"
          :type="UploadType.Image"
          @uploaded="handleRefresh"
        >
          支持 bmp/png/jpeg/jpg/gif 格式，大小不超过 2M
        </UploadFile>
        <!-- 列表 -->
        <ImageTable :loading="loading" :list="list" @delete="handleDelete" />
        <!-- 分页组件 -->
        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="handleRefresh"
        />
      </ElTabPane>

      <!-- tab 2：语音  -->
      <ElTabPane :name="UploadType.Voice">
        <template #label>
          <ElRow align="middle"> <Icon icon="ep:microphone" />语音 </ElRow>
        </template>
        <UploadFile
          v-hasPermi="['mp:material:upload-permanent']"
          :type="UploadType.Voice"
          @uploaded="handleRefresh"
        >
          格式支持 mp3/wma/wav/amr，文件大小不超过 2M，播放长度不超过 60s
        </UploadFile>
        <!-- 列表 -->
        <VoiceTable :list="list" :loading="loading" @delete="handleDelete" />
        <!-- 分页组件 -->
        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="handleRefresh"
        />
      </ElTabPane>

      <!-- tab 3：视频 -->
      <ElTabPane :name="UploadType.Video">
        <template #label>
          <ElRow align="middle"> <Icon icon="ep:video-play" /> 视频 </ElRow>
        </template>
        <ElButton
          v-hasPermi="['mp:material:upload-permanent']"
          type="primary"
          plain
          :disabled="accountId === -1"
          @click="showCreateVideo = true"
        >
          新建视频
        </ElButton>
        <!-- 新建视频的弹窗 -->
        <UploadVideo v-model="showCreateVideo" />
        <!-- 列表 -->
        <VideoTable :list="list" :loading="loading" @delete="handleDelete" />
        <!-- 分页组件 -->
        <Pagination
          :total="total"
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          @pagination="handleRefresh"
        />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
