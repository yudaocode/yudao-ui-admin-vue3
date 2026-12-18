<!-- 工艺路线工序列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesProRouteProcessRespVO } from '@/api/mes/pro/route/process'

import { getSimpleProcessList } from '@/api/mes/pro/process'
import {
  createRouteProcess,
  deleteRouteProcess,
  getRouteProcessListByRoute,
  updateRouteProcess
} from '@/api/mes/pro/route/process'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'RouteProcessList' })

const props = defineProps<{
  routeId: number
  formType: string
}>()

const { t } = useI18n()
const message = useMessage()
const isEditable = computed(() => ['create', 'update'].includes(props.formType))

const loading = ref(false)
const list = ref<MesProRouteProcessRespVO[]>([])
const processList = ref<any[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getRouteProcessListByRoute(props.routeId)
  } finally {
    loading.value = false
  }
}

const formVisible = ref(false)
const formTitle = ref('')
const formLoading = ref(false)
const formType2 = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref<any>({})
const formRules = reactive<FormRules>({
  sort: [{ required: true, message: '序号不能为空', trigger: 'blur' }],
  processId: [{ required: true, message: '工序不能为空', trigger: 'change' }],
  linkType: [{ required: true, message: '工序关系不能为空', trigger: 'change' }],
  keyFlag: [{ required: true, message: '是否关键工序不能为空', trigger: 'change' }],
  checkFlag: [{ required: true, message: '是否需要质检确认不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 加载工序列表 */
async function loadProcessList() {
  processList.value = await getSimpleProcessList()
}

/** 新增或编辑工序 */
function handleForm(type: string, row?: MesProRouteProcessRespVO) {
  formVisible.value = true
  formTitle.value = type === 'create' ? '添加工序' : '编辑工序'
  formType2.value = type
  if (type === 'create') {
    const maxSort = list.value.reduce((max, item) => Math.max(max, item.sort || 0), 0)
    formData.value = {
      routeId: props.routeId,
      sort: maxSort + 1,
      linkType: 3,
      colorCode: '#00AEF3',
      keyFlag: false,
      checkFlag: false,
      prepareTime: 0,
      waitTime: 0
    }
  } else {
    formData.value = { ...row }
  }
  formRef.value?.resetFields()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (formType2.value === 'create') {
      await createRouteProcess(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateRouteProcess(formData.value)
      message.success(t('common.updateSuccess'))
    }
    formVisible.value = false
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 删除工序 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteRouteProcess(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

watch(
  () => props.routeId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)

/** 初始化 */
onMounted(loadProcessList)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <el-row v-if="isEditable" class="mb-10px">
      <el-button type="primary" plain @click="handleForm('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 添加工序
      </el-button>
    </el-row>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="序号" align="center" prop="sort" width="70" fixed="left" />
      <el-table-column
        label="工序编码"
        align="center"
        prop="processCode"
        width="120"
        fixed="left"
      />
      <el-table-column
        label="工序名称"
        align="center"
        prop="processName"
        width="120"
        fixed="left"
      />
      <el-table-column label="下一道工序" align="center" prop="nextProcessName" width="120" />
      <el-table-column label="与下一道工序关系" align="center" prop="linkType" width="150">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_PRO_LINK_TYPE" :value="scope.row.linkType" />
        </template>
      </el-table-column>
      <el-table-column label="关键工序" align="center" prop="keyFlag" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.keyFlag" />
        </template>
      </el-table-column>
      <el-table-column label="质检确认" align="center" prop="checkFlag" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.checkFlag" />
        </template>
      </el-table-column>
      <el-table-column label="准备时间" align="center" prop="prepareTime" width="90">
        <template #default="scope">
          {{ scope.row.prepareTime ? scope.row.prepareTime + '分钟' : '' }}
        </template>
      </el-table-column>
      <el-table-column label="等待时间" align="center" prop="waitTime" width="90">
        <template #default="scope">
          {{ scope.row.waitTime ? scope.row.waitTime + '分钟' : '' }}
        </template>
      </el-table-column>
      <el-table-column label="甘特图颜色" align="center" prop="colorCode" width="100">
        <template #default="scope">
          <div v-if="scope.row.colorCode" class="flex items-center justify-center gap-4px">
            <div
              :style="{ backgroundColor: scope.row.colorCode }"
              class="w-16px h-16px rounded-4px"
            ></div>
            <span>{{ scope.row.colorCode }}</span>
          </div>
        </template>
      </el-table-column>
      <el-table-column v-if="isEditable" label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="formTitle" v-model="formVisible" width="960px">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="140px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="序号" prop="sort">
              <el-input-number v-model="formData.sort" :min="1" controls-position="right" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="工序" prop="processId">
              <el-select v-model="formData.processId" placeholder="请选择工序" filterable>
                <el-option
                  v-for="item in processList"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="与下道工序关系" prop="linkType">
              <el-select v-model="formData.linkType" placeholder="请选择">
                <el-option
                  v-for="dict in getIntDictOptions(DICT_TYPE.MES_PRO_LINK_TYPE)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="甘特图颜色" prop="colorCode">
              <div class="flex items-center gap-8px">
                <el-color-picker v-model="formData.colorCode" />
                <span v-if="formData.colorCode">{{ formData.colorCode }}</span>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="是否关键工序" prop="keyFlag">
              <el-switch v-model="formData.keyFlag" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="是否需要质检确认" prop="checkFlag">
              <el-switch v-model="formData.checkFlag" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="准备时间" prop="prepareTime">
              <el-input-number v-model="formData.prepareTime" :min="0" controls-position="right" />
              <span class="ml-5px">分钟</span>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="等待时间" prop="waitTime">
              <el-input-number v-model="formData.waitTime" :min="0" controls-position="right" />
              <span class="ml-5px">分钟</span>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button type="primary" @click="submitForm" :disabled="formLoading">确 定</el-button>
        <el-button @click="formVisible = false">取 消</el-button>
      </template>
    </Dialog>
  </div>
</template>
