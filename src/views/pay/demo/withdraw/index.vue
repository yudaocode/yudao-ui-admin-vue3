<!-- 示例提现单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PayDemoWithdrawRespVO } from '@/api/pay/demo/withdraw'

import { getDemoWithdrawPage, transferDemoWithdraw } from '@/api/pay/demo/withdraw'
import { useMessage } from '@/hooks/web/useMessage'
import { formatFenToYuan } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

import DemoWithdrawForm from './modules/form.vue'

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<PayDemoWithdrawRespVO[]>([])
const queryParams = reactive<PageParam>({
  pageNo: 1,
  pageSize: 10
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DemoWithdrawForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDemoWithdrawPage(queryParams)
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

/** 新增示例提现单 */
function handleForm() {
  return formRef.value?.open()
}

/** 发起示例提现单转账 */
async function handleTransfer(id: number) {
  try {
    await message.confirm('确认要执行转账操作吗?')
    loading.value = true
    // 发起转账
    const payTransferId = await transferDemoWithdraw(id)
    message.success('转账提交成功，转账单号：' + payTransferId)
    // 刷新列表
    await handleRefresh()
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" />创建示例提现单
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true">
      <el-table-column label="操作" align="center" width="100">
        <template #default="scope">
          <el-button
            v-if="scope.row.status === 0 && !scope.row.payTransferId"
            type="primary"
            link
            @click="handleTransfer(scope.row.id)"
          >
            发起转账
          </el-button>
          <el-button
            v-else-if="scope.row.status === 20"
            type="warning"
            link
            @click="handleTransfer(scope.row.id)"
          >
            重新转账
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="提现单编号" align="center" prop="id" width="100" />
      <el-table-column label="提现标题" align="center" prop="subject" min-width="120" />
      <el-table-column label="提现类型" align="center" prop="type" min-width="90">
        <template #default="scope">
          <el-tag v-if="scope.row.type === 1">支付宝</el-tag>
          <el-tag v-else-if="scope.row.type === 2">微信余额</el-tag>
          <el-tag v-else-if="scope.row.type === 3">钱包余额</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="提现金额" align="center" prop="price" width="120">
        <template #default="scope">
          <span>￥{{ formatFenToYuan(scope.row.price) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="收款人姓名" align="center" prop="userName" min-width="150" />
      <el-table-column label="收款人账号" align="center" prop="userAccount" min-width="250" />
      <el-table-column label="提现状态" align="center" prop="status" width="100">
        <template #default="scope">
          <el-tag v-if="scope.row.status === 0 && !scope.row.payTransferId" type="warning">
            等待转账
          </el-tag>
          <el-tag v-else-if="scope.row.status === 0 && scope.row.payTransferId" type="info">
            转账中
          </el-tag>
          <el-tag v-else-if="scope.row.status === 10" type="success">转账成功</el-tag>
          <el-tag v-else-if="scope.row.status === 20" type="danger">转账失败</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="转账单号" align="center" prop="payTransferId" min-width="120" />
      <el-table-column label="转账渠道" align="center" prop="transferChannelCode" min-width="180">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="scope.row.transferChannelCode" />
        </template>
      </el-table-column>
      <el-table-column
        label="转账时间"
        align="center"
        prop="transferTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column
        label="转账失败原因"
        align="center"
        prop="transferErrorMsg"
        min-width="200"
      />
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DemoWithdrawForm ref="formRef" @success="handleRefresh" />
</template>
