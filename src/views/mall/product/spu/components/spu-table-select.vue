<script lang="ts" setup>
import type { ProductSpuPageReqVO, ProductSpuRespVO } from '@/api/mall/product/spu'

import { CHANGE_EVENT } from 'element-plus'

import { getCategoryList } from '@/api/mall/product/category'
import { getSpuPage } from '@/api/mall/product/spu'
import { defaultProps, handleTree } from '@/utils/tree'

type Spu = Required<ProductSpuRespVO>

/**
 * 商品表格选择对话框
 * 1. 单选模式：
 *    1.1 点击表格左侧的单选框时，结束选择，并关闭对话框
 *    1.2 再次打开时，保持选中状态
 * 2. 多选模式：
 *    2.1 点击表格左侧的多选框时，记录选中的商品
 *    2.2 切换分页时，保持商品的选中的状态
 *    2.3 点击右下角的确定按钮时，结束选择，关闭对话框
 *    2.4 再次打开时，保持选中状态
 */
defineOptions({ name: 'SpuTableSelect' })

withDefaults(
  defineProps<{
    multiple?: boolean // 多选模式
  }>(),
  {
    multiple: false
  }
)
const emits = defineEmits<{
  change: [spu: Spu | Spu[] | any]
}>() // 确认选择时的触发事件

const total = ref(0)
const list = ref<Spu[]>([])
const loading = ref(false)
const dialogVisible = ref(false)
const queryParams = ref<ProductSpuPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  // 默认获取上架的商品
  tabType: 0,
  name: '',
  categoryId: undefined,
  createTime: []
})
const isCheckAll = ref(false)
const isIndeterminate = ref(false) // 全选框是否处于中间状态：不是全部选中 && 任意一个选中
const checkedSpus = ref<ProductSpuRespVO[]>([])
const checkedStatus = ref<Record<string, boolean>>({}) // 选中状态：key 为商品编号，value 为是否选中
const selectedSpuId = ref() // 单选模式下上次选中的商品编号
const categoryList = ref()
const categoryTreeList = ref()

/** 打开弹窗 */
function open(spuList?: ProductSpuRespVO[]) {
  // 重置
  checkedSpus.value = []
  checkedStatus.value = {}
  isCheckAll.value = false
  isIndeterminate.value = false

  // 处理已选中
  if (spuList && spuList.length > 0) {
    checkedSpus.value = [...spuList]
    checkedStatus.value = Object.fromEntries(spuList.map((spu) => [spu.id, true]))
  }

  dialogVisible.value = true
  handleReset()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSpuPage(queryParams.value)
    list.value = data.list as Spu[]
    total.value = data.total
    // checkbox绑定undefined会有问题，需要给一个bool值
    list.value.forEach(
      (spu) => (checkedStatus.value[spu.id] = checkedStatus.value[spu.id] || false)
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
    // 默认获取上架的商品
    tabType: 0,
    name: '',
    categoryId: undefined,
    createTime: []
  }
  handleRefresh()
}

/** 单选中时触发 */
function handleSingleSelected(spu: Spu) {
  emits(CHANGE_EVENT, spu)
  // 关闭弹窗
  dialogVisible.value = false
  // 记住上次选择的ID
  selectedSpuId.value = spu.id
}

/** 多选完成 */
function handleEmitChange() {
  // 关闭弹窗
  dialogVisible.value = false
  emits(CHANGE_EVENT, [...checkedSpus.value])
}

/** 全选/全不选 */
function handleCheckAll(checked: boolean) {
  isCheckAll.value = checked
  isIndeterminate.value = false

  list.value.forEach((spu) => handleCheckOne(checked, spu, false))
}

/**
 * 选中一行
 * @param checked 是否选中
 * @param spu 商品
 * @param isCalcCheckAll 是否计算全选
 */
function handleCheckOne(checked: boolean, spu: Spu, isCalcCheckAll: boolean) {
  if (checked) {
    checkedSpus.value.push(spu)
    checkedStatus.value[spu.id] = true
  } else {
    const index = findCheckedIndex(spu)
    if (index > -1) {
      checkedSpus.value.splice(index, 1)
      checkedStatus.value[spu.id] = false
      isCheckAll.value = false
    }
  }

  // 计算全选框状态
  if (isCalcCheckAll) {
    calculateIsCheckAll()
  }
}

/** 查找商品在已选中商品列表中的索引 */
function findCheckedIndex(spu: Spu) {
  return checkedSpus.value.findIndex((item) => item.id === spu.id)
}

/** 计算全选框状态 */
function calculateIsCheckAll() {
  isCheckAll.value = list.value.every((spu) => checkedStatus.value[spu.id])
  // 计算中间状态：不是全部选中 && 任意一个选中
  isIndeterminate.value = !isCheckAll.value && list.value.some((spu) => checkedStatus.value[spu.id])
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 加载商品分类树
  categoryList.value = await getCategoryList({})
  categoryTreeList.value = handleTree(categoryList.value, 'id', 'parentId')
})

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :appendToBody="true" title="选择商品" width="70%">
    <ContentWrap>
      <el-form
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="68px"
      >
        <el-form-item label="商品名称" prop="name">
          <el-input
            v-model="queryParams.name"
            class="!w-240px"
            clearable
            placeholder="请输入商品名称"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item label="商品分类" prop="categoryId">
          <el-tree-select
            v-model="queryParams.categoryId"
            :data="categoryTreeList"
            :props="defaultProps"
            check-strictly
            class="!w-240px"
            node-key="id"
            placeholder="请选择商品分类"
          />
        </el-form-item>
        <el-form-item label="创建时间" prop="createTime">
          <el-date-picker
            v-model="queryParams.createTime"
            :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
            class="!w-240px"
            end-placeholder="结束日期"
            start-placeholder="开始日期"
            type="daterange"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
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
            <el-radio :value="row.id" v-model="selectedSpuId" @change="handleSingleSelected(row)">
              <!-- 空格不能省略，是为了让单选框不显示label，如果不指定label不会有选中的效果 -->
              &nbsp;
            </el-radio>
          </template>
        </el-table-column>
        <el-table-column key="id" align="center" label="商品编号" prop="id" min-width="60" />
        <el-table-column label="商品图" min-width="80">
          <template #default="{ row }">
            <el-image
              :src="row.picUrl"
              class="h-30px w-30px"
              :preview-src-list="[row.picUrl]"
              preview-teleported
            />
          </template>
        </el-table-column>
        <el-table-column label="商品名称" min-width="200" prop="name" />
        <el-table-column label="商品分类" min-width="100" prop="categoryId">
          <template #default="{ row }">
            <span>{{ categoryList?.find((c) => c.id === row.categoryId)?.name }}</span>
          </template>
        </el-table-column>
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
