<!-- 线索详情页 -->
<script lang="ts" setup>
import type { CrmClueRespVO } from '@/api/crm/clue'
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'

import { getClue, transformClue } from '@/api/crm/clue'
import { getOperateLogPage } from '@/api/crm/operate-log'
import { parseId } from '@/utils'
import { BizTypeEnum } from '@/utils/constants'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { FollowUpList } from '@/views/crm/followup/components'
import { CrmTransferForm, PermissionList } from '@/views/crm/permission/components'

import { ClueForm } from '../components'
import ClueDetailsHeader from './modules/header.vue'
import ClueDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmClueDetail' })

const message = useMessage()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()
const { params } = useRoute()

const clueId = ref(0)
const loading = ref(true)
const detailData = ref<CrmClueRespVO>({} as CrmClueRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])
const permissionListRef = ref<InstanceType<typeof PermissionList>>()
const formRef = ref<InstanceType<typeof ClueForm>>()
const transferFormRef = ref<InstanceType<typeof CrmTransferForm>>()

/** 加载线索详情 */
async function getDetail() {
  loading.value = true
  try {
    detailData.value = await getClue(clueId.value)
    await getOperateLog()
  } finally {
    loading.value = false
  }
}

/** 加载操作日志 */
async function getOperateLog() {
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_CLUE,
    bizId: clueId.value
  })
  logList.value = data.list
}

/** 编辑线索 */
function handleEdit() {
  formRef.value?.open(clueId.value)
}

/** 转移线索 */
function handleTransfer() {
  transferFormRef.value?.open(clueId.value)
}

/** 线索转化为客户 */
async function handleTransform() {
  await message.confirm(`确定将【${detailData.value.name}】转化为客户吗？`)
  await transformClue(clueId.value)
  message.success(`转化客户【${detailData.value.name}】成功`)
  await getDetail()
}

/** 关闭当前标签页 */
function handleClose() {
  delView(unref(currentRoute))
}

/** 初始化 */
onMounted(() => {
  const id = parseId(params.id)
  if (!id) {
    message.warning('参数错误，线索不能为空！')
    handleClose()
    return
  }
  clueId.value = id
  getDetail()
})
</script>

<template>
  <ClueDetailsHeader :clue="detailData" :loading="loading">
    <el-button
      v-if="permissionListRef?.validateWrite"
      v-hasPermi="['crm:clue:update']"
      type="primary"
      @click="handleEdit"
    >
      编辑
    </el-button>
    <el-button
      v-if="permissionListRef?.validateOwnerUser"
      v-hasPermi="['crm:clue:update']"
      type="primary"
      @click="handleTransfer"
    >
      转移
    </el-button>
    <el-button
      v-if="permissionListRef?.validateOwnerUser && !detailData.transformStatus"
      v-hasPermi="['crm:clue:update']"
      type="success"
      @click="handleTransform"
    >
      转化为客户
    </el-button>
    <el-button v-if="detailData.transformStatus" disabled type="success">已转化客户</el-button>
  </ClueDetailsHeader>
  <el-col>
    <el-tabs>
      <el-tab-pane label="跟进记录">
        <FollowUpList :biz-id="clueId" :biz-type="BizTypeEnum.CRM_CLUE" />
      </el-tab-pane>
      <el-tab-pane label="基本信息">
        <ClueDetailsInfo :clue="detailData" />
      </el-tab-pane>
      <el-tab-pane label="团队成员">
        <PermissionList
          ref="permissionListRef"
          :biz-id="detailData.id!"
          :biz-type="BizTypeEnum.CRM_CLUE"
          :show-action="true"
          @quit-team="handleClose"
        />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗 -->
  <ClueForm ref="formRef" @success="getDetail" />
  <CrmTransferForm ref="transferFormRef" :biz-type="BizTypeEnum.CRM_CLUE" @success="handleClose" />
</template>
