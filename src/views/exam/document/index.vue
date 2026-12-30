<!-- 参考资料页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamBankRespVO } from '@/api/exam/bank'
import type { ExamBankDocumentPageReqVO, ExamBankDocumentRespVO } from '@/api/exam/document'

import { deleteDocument, getDocumentPage } from '@/api/exam/document'
import { parseId } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { downloadFileFromUrl } from '@/utils/download'
import { getFileNameFromUrl } from '@/utils/file'
import { ExamBankTree } from '@/views/exam/bank/components'
import { ExamDocumentHighlight } from '@/views/exam/document/components'

import DocumentDetail from './modules/detail.vue'
import DocumentForm from './modules/form.vue'

defineOptions({ name: 'ExamDocument' })

const route = useRoute()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamBankDocumentRespVO[]>([])
const queryParams = reactive<ExamBankDocumentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bankId: undefined,
  keyword: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const listKeyword = ref<string>() // 当前列表使用的关键词；输入框修改后未搜索时，不影响高亮

const bank = ref<ExamBankRespVO>() // 左侧选中的题库

const formRef = ref<InstanceType<typeof DocumentForm>>()
const detailRef = ref<InstanceType<typeof DocumentDetail>>()

/**
 * 按路由设置题库编号
 *
 * @returns 是否合法；带了无法解析的编号时提示，避免误查全部题库的参考资料
 */
function setBankIdByRoute(value: unknown) {
  const bankId = parseId(value)
  if (bankId === undefined && value !== undefined && value !== null && value !== '') {
    message.error('题库编号不正确')
    return false
  }
  queryParams.bankId = bankId
  return true
}

/** 查询列表 */
async function getList() {
  loading.value = true
  try {
    const keyword = queryParams.keyword
    const data = await getDocumentPage(queryParams)
    list.value = data.list
    total.value = data.total
    listKeyword.value = keyword
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await getList()
}

/** 重置搜索条件 */
async function resetQuery() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑参考资料 */
function handleForm(id?: number) {
  return formRef.value?.open(id, bank.value?.id)
}

/** 查看参考资料 */
function handleDetail(id: number) {
  return detailRef.value?.open(id, listKeyword.value)
}

/** 下载附件 */
function handleDownload(row: ExamBankDocumentRespVO) {
  return downloadFileFromUrl({ source: row.fileUrl!, fileName: row.fileName })
}

/** 删除参考资料 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDocument(id)
  message.success('删除成功')
  // 刷新列表
  await getList()
}

/** 页面已缓存时，从题库页再次跳转进来，需要切换到对应的题库 */
watch(
  () => route.query.bankId,
  async (value) => {
    if (route.name !== 'ExamDocument' || value === undefined || !setBankIdByRoute(value)) {
      return
    }
    await handleQuery()
  }
)

/** 初始化 */
onMounted(async () => {
  if (!setBankIdByRoute(route.query.bankId)) {
    loading.value = false
    return
  }
  await handleQuery()
})
</script>

<template>
  <ElRow :gutter="16">
    <!-- 左侧题库 -->
    <ElCol :span="5" :xs="24">
      <ContentWrap>
        <ExamBankTree v-model="queryParams.bankId" v-model:bank="bank" @change="handleQuery" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="19" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          ref="queryFormRef"
          class="-mb-15px"
          :model="queryParams"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="关键词" prop="keyword">
            <ElInput
              v-model="queryParams.keyword"
              placeholder="请输入标题或正文关键词"
              clearable
              maxlength="100"
              class="!w-240px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" />
              搜索
            </ElButton>
            <ElButton @click="resetQuery">
              <Icon icon="ep:refresh" class="mr-5px" />
              重置
            </ElButton>
            <ElButton
              v-hasPermi="['exam:bank-document:create']"
              type="primary"
              plain
              @click="handleForm()"
            >
              <Icon icon="ep:plus" class="mr-5px" />
              新增资料
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list">
          <ElTableColumn label="资料标题" min-width="280">
            <template #default="scope">
              <ExamDocumentHighlight :keyword="listKeyword" :text="scope.row.title" />
              <!-- 正文命中关键词的片段 -->
              <div
                v-for="(snippet, index) in scope.row.snippets"
                :key="index"
                class="mt-4px text-12px text-[var(--el-text-color-secondary)]"
              >
                <ExamDocumentHighlight :keyword="listKeyword" :text="snippet" />
              </div>
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="所属题库"
            align="center"
            prop="bankName"
            width="150"
            show-overflow-tooltip
          />
          <ElTableColumn label="附件" align="center" width="180" show-overflow-tooltip>
            <template #default="scope">
              <ElButton
                v-if="scope.row.fileUrl"
                link
                type="primary"
                @click="handleDownload(scope.row)"
              >
                {{ scope.row.fileName || getFileNameFromUrl(scope.row.fileUrl) }}
              </ElButton>
            </template>
          </ElTableColumn>
          <ElTableColumn label="字数" align="center" prop="contentLength" width="90" />
          <ElTableColumn label="排序" align="center" prop="sort" width="70" />
          <ElTableColumn label="状态" align="center" width="80">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            width="180"
            :formatter="dateTimeColumnFormatter"
          />
          <ElTableColumn label="操作" align="center" width="160" fixed="right">
            <template #default="scope">
              <ElButton
                v-hasPermi="['exam:bank-document:query']"
                link
                type="primary"
                @click="handleDetail(scope.row.id)"
              >
                查看
              </ElButton>
              <ElButton
                v-hasPermi="['exam:bank-document:update']"
                link
                type="primary"
                @click="handleForm(scope.row.id)"
              >
                编辑
              </ElButton>
              <ElButton
                v-hasPermi="['exam:bank-document:delete']"
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 分页 -->
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <DocumentForm ref="formRef" @success="getList" />
  <!-- 详情弹窗 -->
  <DocumentDetail ref="detailRef" />
</template>
