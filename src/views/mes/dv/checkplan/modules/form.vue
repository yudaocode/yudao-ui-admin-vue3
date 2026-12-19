<!-- 点检保养方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesDvCheckPlanRespVO, MesDvCheckPlanSaveReqVO } from '@/api/mes/dv/check-plan'

import { createCheckPlan, getCheckPlan, updateCheckPlan } from '@/api/mes/dv/check-plan'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { DICT_TYPE, MesAutoCodeRuleCode, MesDvCheckPlanStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import CheckPlanMachineryList from './machinery-list.vue'
import CheckPlanSubjectList from './subject-list.vue'

defineOptions({ name: 'CheckPlanForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 编辑；detail - 查看
const isDetail = computed(() => formType.value === 'detail')
const title = computed(() => {
  const titles: Record<string, string> = {
    create: '新增点检保养方案',
    update: '编辑点检保养方案',
    detail: '方案详情'
  }
  return titles[formType.value] || formType.value
})
const formLoading = ref(false)
const activeTab = ref('machinery')
const defaultData: Partial<MesDvCheckPlanRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  startDate: undefined,
  endDate: undefined,
  cycleType: undefined,
  cycleCount: undefined,
  status: MesDvCheckPlanStatusEnum.PREPARE,
  remark: undefined
}
const formData = ref<Partial<MesDvCheckPlanRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '方案编码不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '方案名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '方案类型不能为空', trigger: 'change' }],
  cycleType: [{ required: true, message: '周期类型不能为空', trigger: 'change' }],
  cycleCount: [{ required: true, message: '周期数量不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 生成方案编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_CHECK_PLAN_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getCheckPlan(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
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
    const data = formData.value as MesDvCheckPlanSaveReqVO
    if (formType.value === 'create') {
      await createCheckPlan(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateCheckPlan(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <el-row>
        <el-col :span="24">
          <el-form-item label="方案编码" prop="code">
            <el-input v-model="formData.code" placeholder="请输入方案编码">
              <template #append>
                <el-button @click="generateCode"> 生成 </el-button>
              </template>
            </el-input>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="方案名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入方案名称" />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="方案类型" prop="type">
            <el-select v-model="formData.type" placeholder="请选择方案类型" class="!w-1/1">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_SUBJECT_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="周期数量" prop="cycleCount">
            <el-input-number
              v-model="formData.cycleCount"
              :min="1"
              controls-position="right"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="周期类型" prop="cycleType">
            <el-select v-model="formData.cycleType" placeholder="请选择周期类型" class="!w-1/1">
              <el-option
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_CYCLE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="状态" prop="status">
            <DictTag :type="DICT_TYPE.MES_DV_CHECK_PLAN_STATUS" :value="formData.status!" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="8">
          <el-form-item label="开始日期" prop="startDate">
            <el-date-picker
              v-model="formData.startDate"
              type="date"
              value-format="x"
              placeholder="请选择开始日期"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="8">
          <el-form-item label="结束日期" prop="endDate">
            <el-date-picker
              v-model="formData.endDate"
              type="date"
              value-format="x"
              placeholder="请选择结束日期"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row>
        <el-col :span="24">
          <el-form-item label="备注" prop="remark">
            <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <!-- 编辑/查看时显示子资源 Tab -->
    <el-tabs v-if="formData.id" v-model="activeTab" class="mt-10px">
      <el-tab-pane label="设备清单" name="machinery">
        <CheckPlanMachineryList :plan-id="formData.id!" :form-type="formType" />
      </el-tab-pane>
      <el-tab-pane label="保养项目" name="subject">
        <CheckPlanSubjectList
          :plan-id="formData.id!"
          :form-type="formType"
          :plan-type="formData.type"
        />
      </el-tab-pane>
    </el-tabs>
    <template #footer>
      <el-button v-if="!isDetail" @click="submitForm" type="primary" :disabled="formLoading">
        确 定
      </el-button>
      <el-button @click="dialogVisible = false">{{ isDetail ? '关 闭' : '取 消' }}</el-button>
    </template>
  </Dialog>
</template>
