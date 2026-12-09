<!-- 流程模型列表页 -->
<script lang="ts" setup>
import { cloneDeep } from 'lodash-es'
import draggable from 'vuedraggable'

import { getSimpleCategoryList, updateCategorySortBatch } from '@/api/bpm/category'
import { getModelList } from '@/api/bpm/model'
import { useFormCreate } from '@/plugins/formCreate'

import { CategoryForm } from '../category/components'
import CategoryDraggableModel from './modules/category-draggable-model.vue'
import ModelImportForm from './modules/import-form.vue'

defineOptions({ name: 'BpmModel' })

useFormCreate() // 按需安装 form-create，需在渲染表单之前

const { push } = useRouter()
const message = useMessage()

const loading = ref(true)
const isCategorySorting = ref(false) // 是否处于分类排序状态
const queryParams = reactive({
  name: undefined
})
const categoryGroup: any = ref([]) // 按照分类分组的模型数据
const originalData: any = ref([]) // 分类排序前的原始数据，用于取消排序时恢复
const modelImportFormRef = ref<InstanceType<typeof ModelImportForm>>()
const categoryFormRef = ref<InstanceType<typeof CategoryForm>>()
const formDetailVisible = ref(false)
const formDetailPreview = ref({
  rule: [],
  option: {}
})

/** 刷新流程模型列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 查询模型 + 分类的列表
    const modelList = await getModelList(queryParams.name)
    const categoryList = await getSimpleCategoryList()
    // 按照 category 聚合
    // 注意：必须一次性赋值给 categoryGroup，否则每次操作后，列表会重新渲染，滚动条的位置会偏离！！！
    categoryGroup.value = categoryList.map((category: any) => ({
      ...category,
      modelList: modelList.filter((model: any) => model.categoryName == category.name)
    }))
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  handleRefresh()
}

/** 新增或编辑流程模型 */
function handleForm(id?: string) {
  if (!id) {
    push({ name: 'BpmModelCreate' })
  } else {
    push({
      name: 'BpmModelUpdate',
      params: { id }
    })
  }
}

/** 右上角设置按钮 */
function handleCommand(command: string) {
  switch (command) {
    case 'handleCategoryAdd':
      handleCategoryAdd()
      break
    case 'handleCategorySort':
      handleCategorySort()
      break
    default:
      break
  }
}

/** 新增流程分类 */
function handleCategoryAdd() {
  categoryFormRef.value?.open()
}

/** 开始分类排序 */
function handleCategorySort() {
  // 保存初始数据
  originalData.value = cloneDeep(categoryGroup.value)
  isCategorySorting.value = true
}

/** 取消分类排序 */
function handleCategorySortCancel() {
  // 恢复初始数据
  categoryGroup.value = cloneDeep(originalData.value)
  isCategorySorting.value = false
}

/** 保存分类排序 */
async function handleCategorySortSubmit() {
  // 提交请求
  const ids = categoryGroup.value.map((item: any) => item.id)
  await updateCategorySortBatch(ids)
  isCategorySorting.value = false
  message.success('排序分类成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onActivated(handleRefresh)
</script>

<template>
  <ContentWrap>
    <div class="flex justify-between pl-20px items-center">
      <h3 class="font-extrabold">流程模型</h3>
      <!-- 搜索 -->
      <el-form
        v-if="!isCategorySorting"
        class="-mb-15px flex mr-10px"
        :model="queryParams"
        ref="queryFormRef"
        :inline="true"
        label-width="68px"
        @submit.prevent
      >
        <el-form-item prop="name" class="ml-auto">
          <el-input
            v-model="queryParams.name"
            placeholder="搜索流程"
            clearable
            @keyup.enter="handleQuery"
            class="!w-240px"
          >
            <template #prefix>
              <Icon icon="ep:search" class="mx-10px" />
            </template>
          </el-input>
        </el-form-item>
        <!-- 右上角：新建模型、更多操作 -->
        <el-form-item>
          <el-button type="primary" @click="handleForm()" v-hasPermi="['bpm:model:create']">
            <Icon icon="ep:plus" class="mr-5px" /> 新建模型
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-button @click="modelImportFormRef?.open()" v-hasPermi="['bpm:model:import']">
            <Icon icon="ep:upload" class="mr-5px" /> 导入模型
          </el-button>
        </el-form-item>
        <el-form-item>
          <el-dropdown @command="handleCommand" placement="bottom-end">
            <el-button class="w-30px" plain>
              <Icon icon="ep:setting" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="handleCategoryAdd">
                  <Icon icon="ep:circle-plus" :size="13" class="mr-5px" />
                  新建分类
                </el-dropdown-item>
                <el-dropdown-item command="handleCategorySort">
                  <Icon icon="fa:sort-amount-desc" :size="13" class="mr-5px" />
                  分类排序
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </el-form-item>
      </el-form>
      <div class="mr-20px" v-else>
        <el-button @click="handleCategorySortCancel"> 取 消 </el-button>
        <el-button type="primary" @click="handleCategorySortSubmit"> 保存排序 </el-button>
      </div>
    </div>

    <el-divider />

    <!-- 按照分类，展示其所属的模型列表 -->
    <div class="px-15px">
      <draggable
        :disabled="!isCategorySorting"
        v-model="categoryGroup"
        item-key="id"
        :animation="400"
      >
        <template #item="{ element }">
          <ContentWrap
            class="rounded-lg transition-all duration-300 ease-in-out hover:shadow-xl"
            v-loading="loading"
            :body-style="{ padding: 0 }"
            :key="element.id"
          >
            <CategoryDraggableModel
              :isCategorySorting="isCategorySorting"
              :categoryInfo="element"
              @success="handleRefresh"
            />
          </ContentWrap>
        </template>
      </draggable>
    </div>
  </ContentWrap>

  <!-- 分类表单弹窗 -->
  <CategoryForm ref="categoryFormRef" @success="handleRefresh" />
  <!-- 导入弹窗 -->
  <ModelImportForm ref="modelImportFormRef" @success="handleRefresh" />
  <!-- 表单详情弹窗 -->
  <Dialog title="表单详情" v-model="formDetailVisible" width="800">
    <form-create :rule="formDetailPreview.rule" :option="formDetailPreview.option" />
  </Dialog>
</template>

<style lang="scss" scoped>
:deep() {
  .el-table--fit .el-table__inner-wrapper::before {
    height: 0;
  }

  .el-card {
    border-radius: 8px;
  }

  .el-form--inline .el-form-item {
    margin-right: 10px;
  }

  .el-divider--horizontal {
    margin-top: 6px;
  }
}
</style>
