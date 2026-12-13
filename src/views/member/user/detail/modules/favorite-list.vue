<script lang="ts" setup>
import type { ProductFavoriteRespVO } from '@/api/mall/product/favorite'

import { getFavoritePage } from '@/api/mall/product/favorite'
import { fenToYuanFixed2 } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

const { userId } = defineProps<{ userId: number }>()

const loading = ref(true)
const total = ref(0)
const list = ref<ProductFavoriteRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: null,
  createTime: [],
  userId: NaN
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFavoritePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  queryParams.userId = userId
  handleRefresh()
})
</script>

<template>
  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column key="id" align="center" label="商品编号" width="180" prop="id" />
      <el-table-column label="商品图" min-width="80">
        <template #default="{ row }">
          <el-image
            :src="row.picUrl"
            :preview-src-list="row.picUrl ? [row.picUrl] : []"
            class="h-30px w-30px"
            preview-teleported
          />
        </template>
      </el-table-column>
      <el-table-column :show-overflow-tooltip="true" label="商品名称" min-width="300" prop="name" />
      <el-table-column align="center" label="商品售价" min-width="90" prop="price">
        <template #default="{ row }"> {{ fenToYuanFixed2(row.price) }}元</template>
      </el-table-column>
      <el-table-column align="center" label="销量" min-width="90" prop="salesCount" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="收藏时间"
        prop="createTime"
        width="180"
      />
      <el-table-column align="center" label="状态" min-width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.PRODUCT_SPU_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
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
