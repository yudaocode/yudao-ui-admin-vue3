<!-- 组织详情页 -->
<script lang="ts" setup>
import type { DeptRespVO } from '@/api/system/dept'
import { parseId, isPositiveId } from '@/utils'

import { useTagsViewStore } from '@/store/modules/tagsView'
import { getEmployeeDeptStatistics } from '@/api/hrm/employee'
import { getDept, getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'

import DeptDetailsHeader from './modules/dept-details-header.vue'
import DeptDetailsInfo from './modules/dept-details-info.vue'
import DeptEmployeeList from './modules/dept-employee-list.vue'

defineOptions({ name: 'HrmDeptDetail' })

const route = useRoute()
const message = useMessage()
const { currentRoute, push } = useRouter()
const { delView } = useTagsViewStore()
const deptId = parseId(route.params.id) as number
const loading = ref(true)
const dept = ref<DeptRespVO>({} as DeptRespVO)
const parentDeptName = ref<string>()
const leaderUserName = ref<string>()
const statistics = ref({
  activeCount: 0,
  fullTimeCount: 0,
  nonFullTimeCount: 0
}) // 部门直属员工统计
const activeTab = ref('details')

/** 关闭详情 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'HrmDept' })
}

/** 查询组织详情 */
async function getData() {
  loading.value = true
  try {
    const [deptData, deptList, userList, statisticsList] = await Promise.all([
      getDept(deptId),
      getSimpleDeptList(),
      getSimpleUserList(),
      getEmployeeDeptStatistics()
    ])
    if (!deptData) {
      message.warning('部门不存在')
      close()
      return
    }
    dept.value = deptData
    parentDeptName.value = deptList.find((item) => item.id === deptData.parentId)?.name
    leaderUserName.value = userList.find((item) => item.id === deptData.leaderUserId)?.nickname
    statistics.value = statisticsList.find((item) => item.deptId === deptId) || {
      activeCount: 0,
      fullTimeCount: 0,
      nonFullTimeCount: 0
    }
  } finally {
    loading.value = false
  }
}

/** 前往部门管理 */
function openDeptManagement() {
  push({ name: 'SystemDept' })
}

/** 初始化 */
onMounted(() => {
  if (!isPositiveId(deptId)) {
    message.warning('参数错误，部门不能为空！')
    close()
    return
  }
  getData()
})
</script>

<template>
  <DeptDetailsHeader
    :dept="dept"
    :leader-user-name="leaderUserName"
    :loading="loading"
    :parent-dept-name="parentDeptName"
    :statistics="statistics"
  >
    <el-space wrap>
      <el-button
        v-hasPermi="['system:dept:update']"
        :disabled="!dept.id"
        type="primary"
        @click="openDeptManagement"
      >
        <Icon icon="ep:edit" class="mr-5px" />
        编辑
      </el-button>
      <el-button
        v-hasPermi="['system:dept:delete']"
        :disabled="!dept.id"
        type="danger"
        plain
        @click="openDeptManagement"
      >
        <Icon icon="ep:delete" class="mr-5px" />
        删除
      </el-button>
    </el-space>
  </DeptDetailsHeader>

  <el-col v-loading="loading">
    <el-tabs v-model="activeTab">
      <el-tab-pane label="详细资料" name="details">
        <DeptDetailsInfo
          :dept="dept"
          :leader-user-name="leaderUserName"
          :parent-dept-name="parentDeptName"
        />
      </el-tab-pane>
      <el-tab-pane label="员工列表" name="employees" lazy>
        <DeptEmployeeList v-if="dept.id" :dept-id="dept.id" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
