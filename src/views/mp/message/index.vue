<!-- 公众号消息列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpMessagePageReqVO, MpMessageRespVO } from '@/api/mp/message'

import { getMessagePage } from '@/api/mp/message'
import { DICT_TYPE, MpMsgType } from '@/utils/constants'
import { getStringDictOptions } from '@/utils/dict'
import { WxAccountSelect } from '@/views/mp/components/wx-account-select'
import { WxMsg } from '@/views/mp/components/wx-msg'

import MessageTable from './modules/message-table.vue'

defineOptions({ name: 'MpMessage' })

const loading = ref(false)
const total = ref(0)
const list = ref<MpMessageRespVO[]>([])
const queryParams = reactive<MpMessagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  openid: '',
  accountId: -1,
  type: MpMsgType.Text,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const messageBox = reactive({
  show: false,
  userId: 0
}) // 粉丝消息弹窗

/** 切换公众号 */
function onAccountChanged(id: number) {
  queryParams.accountId = id
  queryParams.pageNo = 1
  handleQuery()
}

/** 刷新列表 */
async function handleRefresh() {
  try {
    loading.value = true
    const data = await getMessagePage(queryParams)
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

/** 重置搜索条件 */
async function handleReset() {
  // 暂存 accountId，并在 reset 后恢复
  const accountId = queryParams.accountId
  queryFormRef.value?.resetFields()
  queryParams.accountId = accountId
  handleQuery()
}

/** 打开粉丝消息弹窗 */
async function handleSend(userId: number) {
  messageBox.userId = userId
  messageBox.show = true
}
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="公众号" prop="accountId">
        <WxAccountSelect @change="onAccountChanged" />
      </el-form-item>
      <el-form-item label="消息类型" prop="type">
        <el-select v-model="queryParams.type" placeholder="请选择消息类型" class="!w-240px">
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.MP_MESSAGE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="用户标识" prop="openid">
        <el-input
          v-model="queryParams.openid"
          placeholder="请输入用户标识"
          clearable
          :v-on="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          style="width: 240px"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          range-separator="-"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <MessageTable :list="list" :loading="loading" @send="handleSend" />
    <Pagination
      v-show="total > 0"
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 发送消息的弹窗 -->
  <el-dialog
    title="粉丝消息列表"
    v-model="messageBox.show"
    @click="messageBox.show = true"
    width="50%"
    destroy-on-close
  >
    <WxMsg :user-id="messageBox.userId" />
  </el-dialog>
</template>
