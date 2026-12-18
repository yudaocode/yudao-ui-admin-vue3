<!-- 招聘职位详情页 -->
<script lang="ts" setup>
import type { HrmOperateLogRespVO } from '@/api/hrm/operate-log'
import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'
import { OperateLog } from '@/components/operate-log'
import { parseId, isPositiveId } from '@/utils'

import { useTagsViewStore } from '@/store/modules/tagsView'
import { getOperateLogPage } from '@/api/hrm/operate-log'
import { getRecruitPost } from '@/api/hrm/recruit/post'
import RecruitPostForm from '@/views/hrm/recruit/post/recruit-post-form.vue'
import { HrmBizType } from '@/utils/constants'

import RecruitPostDetailsHeader from './modules/recruit-post-details-header.vue'
import RecruitPostDetailsInfo from './modules/recruit-post-details-info.vue'

defineOptions({ name: 'HrmRecruitPostDetail' })

const route = useRoute()
const message = useMessage()
const { currentRoute, push } = useRouter()
const { delView } = useTagsViewStore()
const postId = parseId(route.params.id) as number
const loading = ref(true)
const post = ref<HrmRecruitPostRespVO>({} as HrmRecruitPostRespVO)

/** 关闭窗口 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'HrmRecruitPost' })
}

/** 获取详情 */
async function getPost() {
  loading.value = true
  try {
    const data = await getRecruitPost(postId)
    if (!data) {
      message.warning('招聘职位不存在')
      close()
      return
    }
    post.value = data
    await getOperateLog()
  } finally {
    loading.value = false
  }
}

const logList = ref<HrmOperateLogRespVO[]>([])

/** 获取操作日志 */
async function getOperateLog() {
  const data = await getOperateLogPage({
    bizType: HrmBizType.RECRUIT_POST,
    bizId: postId
  })
  logList.value = data.list
}

const formRef = ref<InstanceType<typeof RecruitPostForm>>()

/** 编辑 */
function openForm() {
  formRef.value?.open(postId)
}

/** 初始化 */
onMounted(async () => {
  if (!isPositiveId(postId)) {
    message.warning('参数错误，招聘职位不能为空！')
    close()
    return
  }
  await getPost()
})
</script>

<template>
  <RecruitPostDetailsHeader :loading="loading" :post="post">
    <el-button
      v-hasPermi="['hrm:recruit:post:update']"
      :disabled="!post.id"
      type="primary"
      @click="openForm"
    >
      <Icon class="mr-5px" icon="ep:edit" />
      编辑
    </el-button>
  </RecruitPostDetailsHeader>
  <el-col>
    <el-tabs>
      <el-tab-pane label="详细资料">
        <RecruitPostDetailsInfo :post="post" />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
    </el-tabs>
  </el-col>

  <!-- 表单弹窗：添加/修改 -->
  <RecruitPostForm ref="formRef" @success="getPost" />
</template>
