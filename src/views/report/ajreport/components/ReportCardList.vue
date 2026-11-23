<!-- TODO @AI：目前就 2 个需要；是不是去掉，每个自己搞就好了？ -->
<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="报表编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="报表编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 查询</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="report-card-grid">
      <div v-for="item in list" :key="item.id" class="report-card">
        <div class="report-card__cover">
          <img
            v-if="item.picUrl"
            class="report-card__image"
            :src="item.picUrl"
            :alt="item.name"
            loading="lazy"
          />
          <Icon v-else icon="ep:picture" :size="48" class="report-card__placeholder" />
          <!-- 悬停出现的操作按钮，各按报表类型判断权限 -->
          <div class="report-card__mask">
            <el-button
              circle
              title="分享"
              @click="openShare(item)"
              v-hasPermi="[getReportPermission(reportType, 'share')]"
            >
              <Icon icon="ep:share" />
            </el-button>
            <el-button
              circle
              title="预览"
              @click="openReportPage(item, 'viewer')"
              v-hasPermi="[getReportPermission(reportType, 'query')]"
            >
              <Icon icon="ep:view" />
            </el-button>
            <el-button
              circle
              title="设计"
              @click="openReportPage(item, 'designer')"
              v-hasPermi="[getReportPermission(reportType, 'design')]"
            >
              <Icon icon="ep:edit" />
            </el-button>
          </div>
        </div>
        <div class="report-card__info">
          <div class="report-card__name" :title="item.name">{{ item.name }}</div>
          <div class="report-card__time">{{ formatDate(item.updateTime) }}</div>
        </div>
      </div>
    </div>
    <el-empty v-if="!loading && list.length === 0" description="暂无报表" />
    <!-- 分页 -->
    <el-pagination
      v-show="total > 0"
      v-model:current-page="queryParams.pageNo"
      v-model:page-size="queryParams.pageSize"
      :background="true"
      :page-sizes="[8, 20, 50, 100]"
      :total="total"
      class="float-right mb-15px mt-15px"
      layout="total, sizes, prev, pager, next, jumper"
      @size-change="handleQuery"
      @current-change="getList"
    />
  </ContentWrap>

  <!-- 分享弹窗 -->
  <ShareForm ref="shareFormRef" />
</template>
<script lang="ts" setup>
import { formatDate } from '@/utils/formatTime'
import * as ReportApi from '@/api/report/ajreport/report'
import { getReportPagePath, getReportPermission } from '../utils/constants'
import ShareForm from '../share/ShareForm.vue'

/** 大屏、Excel 报表列表共用的卡片列表，数据固定按 reportType 过滤 */
defineOptions({ name: 'ReportAjReportCardList' })

const props = defineProps<{
  reportType: ReportApi.AjReportType
}>()

const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总数
const list = ref<ReportApi.AjReportVO[]>([]) // 列表的数据
const queryParams = reactive<ReportApi.AjReportPageReqVO>({
  pageNo: 1,
  pageSize: 8,
  name: undefined,
  code: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询报表列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ReportApi.getReportPage({ ...queryParams, type: props.reportType })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 在新窗口打开预览、设计页（路由由宿主的静态路由提供） */
const openReportPage = (row: ReportApi.AjReportVO, page: 'viewer' | 'designer') => {
  const route = router.resolve({
    path: getReportPagePath(props.reportType, page),
    query: { reportCode: row.code }
  })
  window.open(route.href, '_blank')
}

/** 分享操作 */
const shareFormRef = ref()
const openShare = (row: ReportApi.AjReportVO) => {
  shareFormRef.value.open({
    reportCode: row.code,
    reportName: row.name,
    reportType: props.reportType
  })
}

/** 初始化 **/
onMounted(() => {
  getList()
})
// TODO @AI：尽量 unocss 呢！
</script>
<style lang="scss" scoped>
.report-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
  min-height: 120px;
}

.report-card {
  overflow: hidden;
  background: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 6px;
  transition: box-shadow 0.2s;

  &:hover {
    box-shadow: var(--el-box-shadow-light);
  }

  &__cover {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 160px;
    color: var(--el-text-color-placeholder);
    background: var(--el-fill-color-light);
  }

  &__image {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  &__mask {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 16px;
    background: var(--el-overlay-color-lighter);
    opacity: 0;
    transition: opacity 0.2s;
  }

  &:hover &__mask,
  &:focus-within &__mask {
    opacity: 1;
  }

  &__info {
    padding: 10px 14px;
  }

  &__name {
    overflow: hidden;
    font-size: 15px;
    color: var(--el-text-color-primary);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__time {
    margin-top: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }
}

// 触屏没有悬停，按钮常显
@media (hover: none) {
  .report-card__mask {
    opacity: 1;
  }
}
</style>
