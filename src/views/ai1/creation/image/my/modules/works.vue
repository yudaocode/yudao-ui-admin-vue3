<!-- AI 绘图：作品区（创作页右侧的我的作品；与 AI PPT 右侧一致的分页，不搜索、不筛选） -->
<template>
  <ContentWrap
    class="!mb-0"
    :body-style="{ height: '100%', display: 'flex', flexDirection: 'column' }"
  >
    <div class="mb-12px flex items-center justify-between">
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        <span class="mr-8px text-16px font-bold text-[var(--el-text-color-primary)]">
          我的作品
        </span>
        共 {{ total }} 条<template v-if="hasRunning"> · 有生成中任务时每 3 秒刷新</template>
      </span>
      <div class="flex items-center gap-8px">
        <el-button link type="primary" :loading="loading" @click="getList()">
          <Icon icon="ep:refresh" class="mr-4px" /> 刷新
        </el-button>
        <el-button @click="push({ name: 'AiImageMarket' })">
          <Icon icon="ep:shop" class="mr-5px" /> 图片市场
        </el-button>
      </div>
    </div>
    <div v-loading="loading" class="min-h-0 flex-1 overflow-y-auto pr-4px">
      <el-empty v-if="list.length === 0" description="暂无作品，在左侧开始创作吧～" />
      <div v-else class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-12px">
        <ImageCard
          v-for="item in list"
          :key="item.id"
          :image="item"
          @detail="handleDetail"
          @regenerate="(image: AiImageRespVO) => emit('regenerate', image)"
          @delete="handleDelete"
          @inpaint="(image: AiImageRespVO) => maskDialogRef?.open(image)"
          @acted="refreshMine"
        />
      </div>
    </div>
    <!-- 分页：固定在作品区右下角，不随列表滚动 -->
    <div class="flex flex-shrink-0 justify-end">
      <Pagination
        :total="total"
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        @pagination="getList()"
      />
    </div>

    <!-- 详情、局部重绘 -->
    <ImageDetail ref="detailRef" />
    <ImageMaskDialog ref="maskDialogRef" @success="refreshMine" />
  </ContentWrap>
</template>

<script setup lang="ts">
import type { AiImageRespVO } from '@/api/ai1/creation/image'
import { deleteImageMy, getImagePageMy } from '@/api/ai1/creation/image'
import { AiImageStatusEnum } from '@/views/ai1/utils/constants'
import { ImageCard, ImageDetail } from '../../components'
import ImageMaskDialog from './mask-dialog.vue'

defineOptions({ name: 'AiImageWorks' })

const emit = defineEmits(['regenerate'])

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const { push } = useRouter() // 路由

const POLL_INTERVAL = 3000 // 有生成中任务时的刷新间隔

const loading = ref(false) // 列表的加载中
const list = ref<AiImageRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总数
const queryParams = reactive({ pageNo: 1, pageSize: 10 })
/** 是否有生成中的任务 */
const hasRunning = computed(() =>
  list.value.some((item) => item.status === AiImageStatusEnum.IN_PROGRESS)
)

/** 查询列表；silent 为 true 时不显示加载状态（轮询使用） */
const getList = async (silent = false) => {
  if (silent !== true) {
    loading.value = true
  }
  try {
    const data = await getImagePageMy(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 提交成功（创作、Midjourney 动作、局部重绘）：新记录在我的作品第 1 页，回到第 1 页 */
const refreshMine = () => {
  queryParams.pageNo = 1
  getList()
}

/** 详情 */
const detailRef = ref<InstanceType<typeof ImageDetail>>()
const handleDetail = (image: AiImageRespVO) => {
  detailRef.value?.open(image.id, 'mine')
}

/** 删除 */
const handleDelete = async (image: AiImageRespVO) => {
  try {
    await message.delConfirm('确定删除该作品吗？派生作品与图片文件不随之删除。')
  } catch {
    return
  }
  await deleteImageMy(image.id)
  message.success(t('common.delSuccess'))
  await getList()
}

/** 局部重绘 */
const maskDialogRef = ref<InstanceType<typeof ImageMaskDialog>>()

// ========== 轮询 ==========

let pollTimer: ReturnType<typeof setInterval> | undefined // 轮询定时器
let polling = false // 静默轮询是否进行中：上一次未返回时不再发起
/** 开始轮询：有生成中的任务时，静默刷新当前页（不重置页码） */
const startPolling = () => {
  stopPolling()
  pollTimer = setInterval(async () => {
    if (!hasRunning.value || loading.value || polling) {
      return
    }
    polling = true
    try {
      await getList(true)
    } finally {
      polling = false
    }
  }, POLL_INTERVAL)
}

/** 停止轮询 */
const stopPolling = () => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = undefined
  }
}

defineExpose({ refreshMine })

/** 初始化 */
onMounted(() => {
  getList()
  startPolling()
})
onActivated(startPolling)
onDeactivated(stopPolling)
onBeforeUnmount(stopPolling)
</script>
