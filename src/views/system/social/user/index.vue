<!-- 社交用户列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { SocialUserPageReqVO, SocialUserRespVO } from '@/api/system/social/user'

import { getSocialUserPage } from '@/api/system/social/user'
import { createImageViewer } from '@/components/image-viewer'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import SocialUserDetail from './modules/detail.vue'

defineOptions({ name: 'SocialUser' })

const loading = ref(true)
const total = ref(0)
const list = ref<SocialUserRespVO[]>([])
const queryParams = reactive<SocialUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  type: undefined,
  openid: undefined,
  nickname: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof SocialUserDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSocialUserPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 查看社交用户详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 预览用户头像 */
function handleImagePreview(imgUrl: string) {
  createImageViewer({
    urlList: [imgUrl]
  })
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="三方登录" url="https://doc.iocoder.cn/social-user/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="120px"
    >
      <ElFormItem label="社交平台" prop="type">
        <ElSelect
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请选择社交平台"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_SOCIAL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="用户昵称" prop="nickname">
        <ElInput
          v-model="queryParams.nickname"
          class="!w-240px"
          clearable
          placeholder="请输入用户昵称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="社交 openid" prop="openid">
        <ElInput
          v-model="queryParams.openid"
          class="!w-240px"
          clearable
          placeholder="请输入社交 openid"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="社交平台" prop="type">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="社交 openid" prop="openid" />
      <ElTableColumn align="center" label="用户昵称" prop="nickname" />
      <ElTableColumn align="center" label="用户头像" prop="avatar">
        <template #default="{ row }">
          <ElImage
            :src="row.avatar"
            class="h-30px w-30px"
            @click="handleImagePreview(row.avatar)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="更新时间"
        prop="updateTime"
        width="180px"
      />
      <ElTableColumn align="center" fixed="right" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['system:social-user:query']"
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            详情
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 详情弹窗 -->
  <SocialUserDetail ref="detailRef" />
</template>
