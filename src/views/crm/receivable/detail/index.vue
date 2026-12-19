<!-- 回款详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'
import type { CrmReceivableRespVO } from '@/api/crm/receivable'

import { getOperateLogPage } from '@/api/crm/operate-log'
import { BizTypeEnum, CrmAuditStatusEnum } from '@/utils/constants'
import { getReceivable } from '@/api/crm/receivable'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { PermissionList } from '@/views/crm/permission/components'
import { ReceivableForm } from '@/views/crm/receivable/components'

import ReceivableDetailsHeader from './modules/header.vue'
import ReceivableDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmReceivablePlanDetail' })
const props = defineProps<{ id?: number }>()

const route = useRoute()
const message = useMessage()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()

const receivableId = ref(0)
const loading = ref(true)
const detailData = ref<CrmReceivableRespVO>({} as CrmReceivableRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>() // 团队成员列表，提供写权限判断
const formRef = ref<InstanceType<typeof ReceivableForm>>()

/** 加载回款详情 */
async function getDetail(id: number) {
  loading.value = true
  try {
    detailData.value = await getReceivable(id)
    await getOperateLog(id)
  } finally {
    loading.value = false
  }
}

/** 加载回款操作日志 */
async function getOperateLog(receivableId: number) {
  if (!receivableId) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_RECEIVABLE,
    bizId: receivableId
  })
  logList.value = data.list
}

/** 编辑回款 */
function handleEdit() {
  formRef.value?.open(detailData.value.id)
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(async () => {
  const id = parseId(props.id || route.params.id)
  if (!id) {
    message.warning('参数错误，回款不能为空！')
    handleClose()
    return
  }
  receivableId.value = id
  await getDetail(receivableId.value)
})
</script>

<template>
  <ReceivableDetailsHeader v-loading="loading" :receivable="detailData">
    <el-button
      v-if="permissionListRef?.validateWrite && detailData.auditStatus === CrmAuditStatusEnum.DRAFT"
      v-hasPermi="['crm:receivable:update']"
      @click="handleEdit"
    >
      编辑
    </el-button>
  </ReceivableDetailsHeader>
  <el-col>
    <el-tabs>
      <el-tab-pane label="详细资料">
        <ReceivableDetailsInfo :receivable="detailData" />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
      <el-tab-pane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_RECEIVABLE"
          :show-action="true"
          @quit-team="handleClose"
        />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗 -->
  <ReceivableForm ref="formRef" @success="getDetail(detailData.id)" />
</template>
