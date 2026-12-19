<script lang="ts" setup>
import type { AddressRespVO } from '@/api/member/address'

import { getAddressList } from '@/api/member/address'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

const { userId } = defineProps<{ userId: number }>()

const loading = ref(true)
const list = ref<AddressRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getAddressList({ userId })
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
    <el-table-column label="地址编号" align="center" prop="id" width="150px" />
    <el-table-column label="收件人名称" align="center" prop="name" width="150px" />
    <el-table-column label="手机号" align="center" prop="mobile" width="150px" />
    <el-table-column label="所在地区" align="center" prop="areaName" width="150px" />
    <el-table-column label="收件详细地址" align="center" prop="detailAddress" />
    <el-table-column label="是否默认" align="center" prop="defaultStatus" width="150px">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="Number(scope.row.defaultStatus)" />
      </template>
    </el-table-column>
    <el-table-column
      label="创建时间"
      align="center"
      prop="createTime"
      :formatter="dateTimeColumnFormatter"
      width="180px"
    />
  </el-table>
</template>
