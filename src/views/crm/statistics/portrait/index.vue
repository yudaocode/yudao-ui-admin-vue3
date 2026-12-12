<!-- 客户画像分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmStatisticsPortraitReqVO } from '@/api/crm/statistics/portrait'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

import PortraitCustomerArea from './modules/portrait-customer-area.vue'
import PortraitCustomerIndustry from './modules/portrait-customer-industry.vue'
import PortraitCustomerLevel from './modules/portrait-customer-level.vue'
import PortraitCustomerSource from './modules/portrait-customer-source.vue'

defineOptions({ name: 'CrmStatisticsPortrait' })

const queryParams = reactive<CrmStatisticsPortraitReqVO>({
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  times: [
    // 默认显示最近一周的数据
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 7))),
    formatDateTime(endOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24)))
  ]
})
const queryFormRef = ref<FormInstance>()
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])

const userListByDeptId = computed(() =>
  queryParams.deptId
    ? userList.value.filter((u: UserSimpleRespVO) => u.deptId === queryParams.deptId)
    : []
)

const activeTab = ref('areaRef')
const areaRef = ref<InstanceType<typeof PortraitCustomerArea>>()
const levelRef = ref<InstanceType<typeof PortraitCustomerLevel>>()
const sourceRef = ref<InstanceType<typeof PortraitCustomerSource>>()
const industryRef = ref<InstanceType<typeof PortraitCustomerIndustry>>()

/** 搜索：刷新当前页签的统计 */
function handleQuery() {
  switch (activeTab.value) {
    case 'areaRef': // 城市分布分析
      areaRef.value?.loadData?.()
      break
    case 'levelRef': // 客户级别分析
      levelRef.value?.loadData?.()
      break
    case 'sourceRef': // 客户来源分析
      sourceRef.value?.loadData?.()
      break
    case 'industryRef': // 客户行业分析
      industryRef.value?.loadData?.()
      break
  }
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 切换页签时刷新当前页签 */
watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
  userList.value = handleTree(await getSimpleUserList())
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="时间范围" prop="orderDate">
        <el-date-picker
          v-model="queryParams.times"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </el-form-item>
      <el-form-item label="归属部门" prop="deptId">
        <el-tree-select
          v-model="queryParams.deptId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          class="!w-240px"
          node-key="id"
          placeholder="请选择归属部门"
          @change="queryParams.userId = undefined"
        />
      </el-form-item>
      <el-form-item label="员工" prop="userId">
        <el-select v-model="queryParams.userId" class="!w-240px" clearable placeholder="员工">
          <el-option
            v-for="(user, index) in userListByDeptId"
            :key="index"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 客户统计 -->
  <el-col>
    <el-tabs v-model="activeTab">
      <!-- 城市分布分析 -->
      <el-tab-pane label="城市分布分析" lazy name="areaRef">
        <PortraitCustomerArea ref="areaRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户级别分析 -->
      <el-tab-pane label="客户级别分析" lazy name="levelRef">
        <PortraitCustomerLevel ref="levelRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户来源分析 -->
      <el-tab-pane label="客户来源分析" lazy name="sourceRef">
        <PortraitCustomerSource ref="sourceRef" :query-params="queryParams" />
      </el-tab-pane>
      <!-- 客户行业分析 -->
      <el-tab-pane label="客户行业分析" lazy name="industryRef">
        <PortraitCustomerIndustry ref="industryRef" :query-params="queryParams" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
