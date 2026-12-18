<!-- 回款计划详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'
import type { CrmReceivablePlanRespVO } from '@/api/crm/receivable/plan'

import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { getReceivablePlan } from '@/api/crm/receivable/plan'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { PermissionList } from '@/views/crm/permission/components'
import { ReceivablePlanForm } from '@/views/crm/receivable/plan/components'

import ReceivablePlanDetailsHeader from './modules/header.vue'
import ReceivablePlanDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmReceivablePlanDetail' })

const message = useMessage()
const { params } = useRoute()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()

const receivablePlanId = ref(0)
const loading = ref(true)
const detailData = ref<CrmReceivablePlanRespVO>({} as CrmReceivablePlanRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>() // 团队成员列表，提供写权限判断
const formRef = ref<InstanceType<typeof ReceivablePlanForm>>()

/** 加载回款计划详情 */
async function getDetail(id: number) {
  loading.value = true
  try {
    detailData.value = await getReceivablePlan(id)
    await getOperateLog(id)
  } finally {
    loading.value = false
  }
}

/** 加载回款计划操作日志 */
async function getOperateLog(receivablePlanId: number) {
  if (!receivablePlanId) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_RECEIVABLE_PLAN,
    bizId: receivablePlanId
  })
  logList.value = data.list
}

/** 编辑回款计划 */
function handleEdit() {
  formRef.value?.open(detailData.value.id)
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(async () => {
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，回款计划不能为空！')
    handleClose()
    return
  }
  receivablePlanId.value = id
  await getDetail(receivablePlanId.value)
})
</script>

<template>
  <ReceivablePlanDetailsHeader v-loading="loading" :receivable-plan="detailData">
    <el-button
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:receivable-plan:update']"
      @click="handleEdit"
    >
      编辑
    </el-button>
  </ReceivablePlanDetailsHeader>
  <el-col>
    <el-tabs>
      <el-tab-pane label="详细资料">
        <ReceivablePlanDetailsInfo :receivable-plan="detailData" />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
      <el-tab-pane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_RECEIVABLE_PLAN"
          :show-action="true"
          @quit-team="handleClose"
        />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗 -->
  <ReceivablePlanForm ref="formRef" @success="getDetail(detailData.id)" />
</template>
