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
    <div
      v-loading="loading"
      class="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] min-h-120px gap-20px"
    >
      <div
        v-for="item in list"
        :key="item.id"
        class="group overflow-hidden border border-[var(--el-border-color-lighter)] rounded-6px border-solid bg-[var(--el-bg-color)] transition-shadow duration-200 hover:[box-shadow:var(--el-box-shadow-light)]"
      >
        <div
          class="relative h-160px flex items-center justify-center bg-[var(--el-fill-color-light)] text-[var(--el-text-color-placeholder)]"
        >
          <img
            v-if="item.picUrl"
            class="h-full w-full object-cover"
            :src="item.picUrl"
            :alt="item.name"
            loading="lazy"
          />
          <Icon v-else icon="ep:picture" :size="48" />
          <!-- 悬停或聚焦时出现操作按钮；触屏没有悬停，按钮常显 -->
          <div
            class="absolute inset-0 flex items-center justify-center gap-16px bg-[var(--el-overlay-color-lighter)] opacity-0 transition-opacity duration-200 [@media(hover:none)]:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
          >
            <el-button
              circle
              title="分享"
              @click="openShare(item)"
              v-hasPermi="['report:aj:dashboard:share']"
            >
              <Icon icon="ep:share" />
            </el-button>
            <el-button
              circle
              title="预览"
              @click="openReportPage(item, 'viewer')"
              v-hasPermi="['report:aj:dashboard:query']"
            >
              <Icon icon="ep:view" />
            </el-button>
            <el-button
              circle
              title="设计"
              @click="openReportPage(item, 'designer')"
              v-hasPermi="['report:aj:dashboard:design']"
            >
              <Icon icon="ep:edit" />
            </el-button>
            <el-button
              circle
              title="删除"
              @click="handleDelete(item)"
              v-hasPermi="['report:aj:report:delete']"
            >
              <Icon icon="ep:delete" />
            </el-button>
          </div>
        </div>
        <div class="px-14px py-10px">
          <div class="truncate text-15px text-[var(--el-text-color-primary)]" :title="item.name">
            {{ item.name }}
          </div>
          <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
            {{ formatDate(item.updateTime) }}
          </div>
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
import { AJ_REPORT_TYPE } from '../utils/constants'
import ShareForm from '../share/ShareForm.vue'

defineOptions({ name: 'ReportAjDashboard' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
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

/** 查询大屏列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await ReportApi.getReportPage({ ...queryParams, type: AJ_REPORT_TYPE.DASHBOARD })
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

/** 在新窗口打开预览、设计页 */
const openReportPage = (row: ReportApi.AjReportVO, page: 'viewer' | 'designer') => {
  const route = router.resolve({
    path: `/report/aj/dashboard/${page}`,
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
    reportType: AJ_REPORT_TYPE.DASHBOARD
  })
}

/** 删除操作 */
const handleDelete = async (row: ReportApi.AjReportVO) => {
  try {
    // 删除的二次确认：后端连带删除大屏内容；分享记录保留，但访问时按链接失效处理
    await message.delConfirm(
      `是否确认删除大屏「${row.name}」？删除后，该大屏的分享链接将无法访问。`
    )
    // 发起删除
    await ReportApi.deleteReport(row.id!)
    message.success(t('common.delSuccess'))
    // 刷新列表：删除当前页最后一张卡片时，回到上一页
    if (list.value.length === 1 && queryParams.pageNo && queryParams.pageNo > 1) {
      queryParams.pageNo--
    }
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
