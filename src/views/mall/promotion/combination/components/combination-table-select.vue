<script lang="ts" setup>
import type {
  CombinationActivityPageItemRespVO,
  CombinationActivityRespVO
} from '@/api/mall/promotion/combination/combination-activity'

import { CHANGE_EVENT } from 'element-plus'

import { getCategoryList } from '@/api/mall/product/category'
import { getCombinationActivityPage } from '@/api/mall/promotion/combination/combination-activity'
import { formatFenToYuan, fenToYuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDateRangeText, dateTimeColumnFormatter } from '@/utils/date'
import { handleTree } from '@/utils/tree'

type CombinationActivityVO = Required<CombinationActivityPageItemRespVO>

/**
 * 活动表格选择对话框
 * 1. 单选模式：
 *    1.1 点击表格左侧的单选框时，结束选择，并关闭对话框
 *    1.2 再次打开时，保持选中状态
 * 2. 多选模式：
 *    2.1 点击表格左侧的多选框时，记录选中的活动
 *    2.2 切换分页时，保持活动的选中状态
 *    2.3 点击右下角的确定按钮时，结束选择，关闭对话框
 *    2.4 再次打开时，保持选中状态
 */
defineOptions({ name: 'CombinationTableSelect' })

const emits = defineEmits<{
  change: [CombinationActivityApi: CombinationActivityVO | CombinationActivityVO[] | any]
}>() // 确认选择时的触发事件

withDefaults(
  defineProps<{
    multiple?: boolean // 多选模式
  }>(),
  {
    multiple: false
  }
)

const total = ref(0)
const list = ref<CombinationActivityVO[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const queryParams = ref({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  status: undefined
})

/** 打开弹窗 */
function open(combinationList?: CombinationActivityRespVO[]) {
  // 重置
  checkedActivities.value = []
  checkedStatus.value = {}
  isCheckAll.value = false
  isIndeterminate.value = false

  // 处理已选中
  if (combinationList && combinationList.length > 0) {
    checkedActivities.value = [...combinationList]
    checkedStatus.value = Object.fromEntries(
      combinationList.map((activityVO) => [activityVO.id, true])
    )
  }

  dialogVisible.value = true
  handleReset()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCombinationActivityPage(queryParams.value)
    list.value = data.list as CombinationActivityVO[]
    total.value = data.total
    // checkbox绑定undefined会有问题，需要给一个bool值
    list.value.forEach(
      (activityVO) =>
        (checkedStatus.value[activityVO.id] = checkedStatus.value[activityVO.id] || false)
    )
    // 计算全选框状态
    calculateIsCheckAll()
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.value.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.value = {
    pageNo: 1,
    pageSize: 10,
    name: undefined,
    status: undefined
  }
  handleRefresh()
}

/** 格式化拼团价格：取活动商品的最低拼团价 */
function formatCombinationPrice(products) {
  const combinationPrice = Math.min(...products.map((item) => item.combinationPrice))
  return `￥${formatFenToYuan(combinationPrice)}`
}

const isCheckAll = ref(false)
const isIndeterminate = ref(false) // 全选框是否处于中间状态：不是全部选中 && 任意一个选中
const checkedActivities = ref<Array<CombinationActivityVO | CombinationActivityRespVO>>([]) // 已选活动：分页行或打开时传入的活动
const checkedStatus = ref<Record<string, boolean>>({}) // 选中状态：key为活动ID，value为是否选中

const selectedActivityId = ref()
/** 单选中时触发 */
function handleSingleSelected(combinationActivityVO: CombinationActivityVO) {
  emits(CHANGE_EVENT, combinationActivityVO)
  // 关闭弹窗
  dialogVisible.value = false
  // 记住上次选择的ID
  selectedActivityId.value = combinationActivityVO.id
}

/** 多选完成 */
function handleEmitChange() {
  // 关闭弹窗
  dialogVisible.value = false
  emits(CHANGE_EVENT, [...checkedActivities.value])
}

/** 全选/全不选 */
function handleCheckAll(checked: boolean) {
  isCheckAll.value = checked
  isIndeterminate.value = false

  list.value.forEach((combinationActivity) => handleCheckOne(checked, combinationActivity, false))
}

/**
 * 选中一行
 * @param checked 是否选中
 * @param combinationActivity 活动
 * @param isCalcCheckAll 是否计算全选
 */
function handleCheckOne(
  checked: boolean,
  combinationActivity: CombinationActivityVO,
  isCalcCheckAll: boolean
) {
  if (checked) {
    checkedActivities.value.push(combinationActivity)
    checkedStatus.value[combinationActivity.id] = true
  } else {
    const index = findCheckedIndex(combinationActivity)
    if (index > -1) {
      checkedActivities.value.splice(index, 1)
      checkedStatus.value[combinationActivity.id] = false
      isCheckAll.value = false
    }
  }

  // 计算全选框状态
  if (isCalcCheckAll) {
    calculateIsCheckAll()
  }
}

/** 查找活动在已选中活动列表中的索引 */
function findCheckedIndex(activityVO: CombinationActivityVO) {
  return checkedActivities.value.findIndex((item) => item.id === activityVO.id)
}

/** 计算全选框状态 */
function calculateIsCheckAll() {
  isCheckAll.value = list.value.every((activityVO) => checkedStatus.value[activityVO.id])
  // 计算中间状态：不是全部选中 && 任意一个选中
  isIndeterminate.value =
    !isCheckAll.value && list.value.some((activityVO) => checkedStatus.value[activityVO.id])
}

const categoryList = ref()
const categoryTreeList = ref()

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 获得分类树
  categoryList.value = await getCategoryList({})
  categoryTreeList.value = handleTree(categoryList.value, 'id', 'parentId')
})

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :appendToBody="true" title="选择活动" width="70%">
    <ContentWrap>
      <!-- 搜索 -->
      <el-form
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="68px"
      >
        <el-form-item label="活动名称" prop="name">
          <el-input
            v-model="queryParams.name"
            placeholder="请输入活动名称"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          />
        </el-form-item>
        <el-form-item label="活动状态" prop="status">
          <el-select
            v-model="queryParams.status"
            placeholder="请选择活动状态"
            clearable
            class="!w-240px"
          >
            <el-option
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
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
      <el-table v-loading="loading" :data="list" show-overflow-tooltip>
        <!-- 1. 多选模式（不能使用type="selection"，Element会忽略Header插槽） -->
        <el-table-column width="55" v-if="multiple">
          <template #header>
            <el-checkbox
              v-model="isCheckAll"
              :indeterminate="isIndeterminate"
              @change="handleCheckAll"
            />
          </template>
          <template #default="{ row }">
            <el-checkbox
              v-model="checkedStatus[row.id]"
              @change="(checked: boolean) => handleCheckOne(checked, row, true)"
            />
          </template>
        </el-table-column>
        <!-- 2. 单选模式 -->
        <el-table-column label="#" width="55" v-else>
          <template #default="{ row }">
            <el-radio
              :value="row.id"
              v-model="selectedActivityId"
              @change="handleSingleSelected(row)"
            >
              <!-- 空格不能省略，是为了让单选框不显示label，如果不指定label不会有选中的效果 -->
              &nbsp;
            </el-radio>
          </template>
        </el-table-column>
        <el-table-column label="活动编号" prop="id" min-width="80" />
        <el-table-column label="活动名称" prop="name" min-width="140" />
        <el-table-column label="活动时间" min-width="210">
          <template #default="scope">
            {{ formatDateRangeText(scope.row.startTime, scope.row.endTime) }}
          </template>
        </el-table-column>
        <el-table-column label="商品图片" prop="spuName" min-width="80">
          <template #default="scope">
            <el-image
              :src="scope.row.picUrl"
              class="h-40px w-40px"
              :preview-src-list="[scope.row.picUrl]"
              preview-teleported
            />
          </template>
        </el-table-column>
        <el-table-column label="商品标题" prop="spuName" min-width="300" />
        <el-table-column
          label="原价"
          prop="marketPrice"
          min-width="100"
          :formatter="fenToYuanFormatter"
        />
        <el-table-column label="拼团价" prop="seckillPrice" min-width="100">
          <template #default="scope">
            {{ formatCombinationPrice(scope.row.products) }}
          </template>
        </el-table-column>
        <el-table-column label="开团组数" prop="groupCount" min-width="100" />
        <el-table-column label="成团组数" prop="groupSuccessCount" min-width="100" />
        <el-table-column label="购买次数" prop="recordCount" min-width="100" />
        <el-table-column label="活动状态" align="center" prop="status" min-width="100">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
          </template>
        </el-table-column>
        <el-table-column
          label="创建时间"
          align="center"
          prop="createTime"
          :formatter="dateTimeColumnFormatter"
          width="180px"
        />
      </el-table>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
    <template #footer v-if="multiple">
      <el-button type="primary" @click="handleEmitChange">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
