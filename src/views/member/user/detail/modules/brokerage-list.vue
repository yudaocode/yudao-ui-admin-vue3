<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BrokerageUserPageReqVO, BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'

import { getBrokerageUserPage } from '@/api/mall/trade/brokerage/user'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'UserBrokerageList' })

const { bindUserId } = defineProps<{ bindUserId: number }>()

const loading = ref(true)
const total = ref(0)
const list = ref<BrokerageUserRespVO[]>([])
const queryParams = reactive<Omit<BrokerageUserPageReqVO, 'level'> & { level?: string }>({
  pageNo: 1,
  pageSize: 10,
  bindUserId: undefined,
  level: '',
  bindUserTime: []
}) // level 为单选按钮值（字符串），空串表示全部
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    queryParams.bindUserId = bindUserId
    const data = await getBrokerageUserPage(queryParams as unknown as BrokerageUserPageReqVO)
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="85px"
    >
      <el-form-item label="用户类型" prop="level">
        <el-radio-group v-model="queryParams.level" @change="handleQuery">
          <el-radio-button checked>全部</el-radio-button>
          <el-radio-button value="1">一级推广人</el-radio-button>
          <el-radio-button value="2">二级推广人</el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="绑定时间" prop="bindUserTime">
        <el-date-picker
          v-model="queryParams.bindUserTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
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
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="用户编号" align="center" prop="id" min-width="80px" />
      <el-table-column label="头像" align="center" prop="avatar" width="70px">
        <template #default="scope">
          <el-avatar :src="scope.row.avatar" />
        </template>
      </el-table-column>
      <el-table-column label="昵称" align="center" prop="nickname" min-width="80px" />
      <el-table-column label="等级" align="center" prop="level" min-width="80px">
        <template #default="scope">
          <el-tag v-if="scope.row.bindUserId === bindUserId">一级</el-tag>
          <el-tag v-else>二级</el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="绑定时间"
        align="center"
        prop="bindUserTime"
        :formatter="dateTimeColumnFormatter"
        width="170px"
      />
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
