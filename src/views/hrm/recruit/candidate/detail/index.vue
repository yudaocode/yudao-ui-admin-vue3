<!-- 候选人详情页 -->
<script lang="ts" setup>
import type { HrmOperateLogRespVO } from '@/api/hrm/operate-log'
import type { HrmRecruitCandidateRespVO } from '@/api/hrm/recruit/candidate'
import type { HrmRecruitInterviewRespVO } from '@/api/hrm/recruit/interview'
import { OperateLog } from '@/components/operate-log'
import { parseId, isPositiveId } from '@/utils'

import { useTagsViewStore } from '@/store/modules/tagsView'
import { getOperateLogPage } from '@/api/hrm/operate-log'
import { getRecruitCandidate } from '@/api/hrm/recruit/candidate'
import { getRecruitInterviewListByCandidate } from '@/api/hrm/recruit/interview'
import RecruitCandidateForm from '@/views/hrm/recruit/candidate/recruit-candidate-form.vue'
import { HrmBizType } from '@/utils/constants'

import RecruitCandidateDetailsHeader from './modules/recruit-candidate-details-header.vue'
import RecruitCandidateDetailsInfo from './modules/recruit-candidate-details-info.vue'
import RecruitCandidateInterviewList from './modules/recruit-candidate-interview-list.vue'
import RecruitCandidateMaterialFiles from './modules/recruit-candidate-material-files.vue'

defineOptions({ name: 'HrmRecruitCandidateDetail' })

const route = useRoute()
const message = useMessage()
const { currentRoute, push } = useRouter()
const { delView } = useTagsViewStore()
const candidateId = parseId(route.params.id) as number
const loading = ref(true)
const activeTab = ref('detail')
const candidate = ref<HrmRecruitCandidateRespVO>({} as HrmRecruitCandidateRespVO)

/** 关闭窗口 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'HrmRecruitCandidate' })
}

/** 获取详情 */
async function getCandidate() {
  loading.value = true
  try {
    const data = await getRecruitCandidate(candidateId)
    if (!data) {
      message.warning('招聘候选人不存在')
      close()
      return
    }
    candidate.value = data
    await Promise.all([getInterviewList(), getOperateLog()])
  } finally {
    loading.value = false
  }
}

const interviewList = ref<HrmRecruitInterviewRespVO[]>([])

/** 获取面试记录 */
async function getInterviewList() {
  interviewList.value = await getRecruitInterviewListByCandidate(candidateId)
}

const logList = ref<HrmOperateLogRespVO[]>([])

/** 获取操作日志 */
async function getOperateLog() {
  const data = await getOperateLogPage({
    bizType: HrmBizType.RECRUIT_CANDIDATE,
    bizId: candidateId
  })
  logList.value = data.list
}

const formRef = ref<InstanceType<typeof RecruitCandidateForm>>()

/** 编辑 */
function openForm() {
  formRef.value?.open(candidateId)
}

/** 初始化 */
onMounted(async () => {
  if (!isPositiveId(candidateId)) {
    message.warning('参数错误，招聘候选人不能为空！')
    close()
    return
  }
  await getCandidate()
})
</script>

<template>
  <RecruitCandidateDetailsHeader :candidate="candidate" :loading="loading">
    <el-button
      v-hasPermi="['hrm:recruit:candidate:update']"
      :disabled="!candidate.id"
      type="primary"
      @click="openForm"
    >
      <Icon class="mr-5px" icon="ep:edit" />编辑
    </el-button>
  </RecruitCandidateDetailsHeader>
  <el-col>
    <el-tabs v-model="activeTab">
      <el-tab-pane label="详细资料" name="detail">
        <RecruitCandidateDetailsInfo :candidate="candidate" />
      </el-tab-pane>
      <el-tab-pane label="材料附件" name="file" lazy>
        <RecruitCandidateMaterialFiles :candidate="candidate" />
      </el-tab-pane>
      <el-tab-pane label="面试记录" name="interview" lazy>
        <RecruitCandidateInterviewList :interview-list="interviewList" />
      </el-tab-pane>
      <el-tab-pane label="操作记录" name="operateLog">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗：添加/修改 -->
  <RecruitCandidateForm ref="formRef" @success="getCandidate" />
</template>
