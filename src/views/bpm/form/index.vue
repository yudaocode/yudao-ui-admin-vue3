<!-- 流程表单列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmFormPageReqVO, BpmFormRespVO } from '@/api/bpm/form'

import { deleteForm, getForm, getFormPage } from '@/api/bpm/form'
import { useFormCreate } from '@/plugins/form-create'
import { DICT_TYPE } from '@/utils/constants'
import { setPreviewConfAndFields } from '@/components/form-create'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmForm' })

useFormCreate() // 按需安装 form-create，需在渲染表单之前

const message = useMessage()
const { t } = useI18n()
const { currentRoute, push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmFormRespVO[]>([])
const queryParams = reactive<BpmFormPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const detailVisible = ref(false)
const detailData = ref({
  rule: [],
  option: {}
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFormPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增、编辑或复制流程表单 */
function handleForm(type: string, id?: number) {
  const toRouter: { name: string; query: { type: string; id?: number } } = {
    name: 'BpmFormEditor',
    query: {
      type
    }
  }
  // 表单新建的时候 id 传的是 event，需要排除
  if (typeof id === 'number' || typeof id === 'string') {
    toRouter.query.id = id
  }
  push(toRouter)
}

/** 查看流程表单详情 */
async function handleDetail(id: number) {
  const data = await getForm(id)
  setPreviewConfAndFields(detailData, data.conf, data.fields)
  detailVisible.value = true
}

/** 删除流程表单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteForm(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 表单保存返回后重新加载列表 */
watch(
  () => currentRoute.value,
  () => {
    handleRefresh()
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="审批接入（流程表单）" url="https://doc.iocoder.cn/bpm/use-bpm-form/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="表单名" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入表单名"
          @keyup.enter="handleQuery"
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
        <el-button
          v-hasPermi="['bpm:form:create']"
          plain
          type="primary"
          @click="handleForm('create')"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column align="center" label="编号" prop="id" />
      <el-table-column align="center" label="表单名" prop="name" />
      <el-table-column align="center" label="状态" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="备注" prop="remark" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
      />
      <el-table-column align="center" label="操作">
        <template #default="scope">
          <el-button
            v-hasPermi="['bpm:form:update']"
            link
            type="primary"
            @click="handleForm('copy', scope.row.id)"
          >
            复制
          </el-button>
          <el-button
            v-hasPermi="['bpm:form:update']"
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
          >
            编辑
          </el-button>
          <el-button v-hasPermi="['bpm:form:query']" link @click="handleDetail(scope.row.id)">
            详情
          </el-button>
          <el-button
            v-hasPermi="['bpm:form:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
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

  <!-- 详情弹窗 -->
  <Dialog v-model="detailVisible" title="表单详情" width="800">
    <form-create :option="detailData.option" :rule="detailData.rule" />
  </Dialog>
</template>
