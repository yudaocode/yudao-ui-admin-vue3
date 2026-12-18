<!-- 工作站人力资源列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesMdWorkstationWorkerRespVO,
  MesMdWorkstationWorkerSaveReqVO
} from '@/api/mes/md/workstation/worker'
import type { PostSimpleRespVO } from '@/api/system/post'

import {
  createWorkstationWorker,
  deleteWorkstationWorker,
  getWorkstationWorkerList,
  updateWorkstationWorker
} from '@/api/mes/md/workstation/worker'
import { getSimplePostList } from '@/api/system/post'

defineOptions({ name: 'WorkstationWorkerList' })

const props = defineProps<{
  workstationId: number // 工作站编号
  formType: string // 业务表单的类型
}>()

const { t } = useI18n()
const message = useMessage()
const isDetail = computed(() => props.formType === 'detail')

const loading = ref(false)
const list = ref<MesMdWorkstationWorkerRespVO[]>([])
const postList = ref<PostSimpleRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getWorkstationWorkerList(props.workstationId)
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}人员`)
const formLoading = ref(false)
const formData = ref<Partial<MesMdWorkstationWorkerRespVO>>({
  id: undefined as number | undefined,
  workstationId: undefined as number | undefined,
  postId: undefined as number | undefined,
  quantity: 1,
  remark: undefined as string | undefined
})
const formRules = reactive<FormRules>({
  postId: [{ required: true, message: '岗位不能为空', trigger: 'change' }],
  quantity: [{ required: true, message: '数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 新增或编辑人员 */
async function handleForm(row?: MesMdWorkstationWorkerRespVO) {
  dialogVisible.value = true
  resetForm()
  // 加载岗位列表
  postList.value = await getSimplePostList()
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) {
    return
  }
  const valid = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as MesMdWorkstationWorkerSaveReqVO
    if (data.id) {
      await updateWorkstationWorker(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createWorkstationWorker(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    workstationId: props.workstationId,
    postId: undefined,
    quantity: 1,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 删除人员 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteWorkstationWorker(id)
    message.success('删除成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听 workstationId 变化，加载列表 */
watch(
  () => props.workstationId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <el-button
      type="primary"
      plain
      size="small"
      @click="handleForm()"
      class="mb-10px"
      v-if="!isDetail"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 添加人员
    </el-button>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true" border>
      <el-table-column label="岗位编号" align="center" prop="postId" />
      <el-table-column label="岗位名称" align="center" prop="postName" />
      <el-table-column label="数量" align="center" prop="quantity" width="100" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="操作" align="center" width="120" v-if="!isDetail">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm(scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="500px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        v-loading="formLoading"
      >
        <el-form-item label="岗位" prop="postId">
          <el-select v-model="formData.postId" placeholder="请选择岗位" class="!w-1/1">
            <el-option
              v-for="post in postList"
              :key="post.id"
              :label="post.name"
              :value="post.id!"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="数量" prop="quantity">
          <el-input-number
            v-model="formData.quantity"
            :min="1"
            controls-position="right"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
