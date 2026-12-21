<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CodegenColumnRespVO, CodegenTableRespVO } from '@/api/infra/codegen'

import { createEmptyCodegenTableRespVO, getCodegenTableList } from '@/api/infra/codegen'
import { useValidator } from '@/hooks/web/useValidator'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MenuSelect } from '@/views/system/menu/components'

defineOptions({ name: 'InfraCodegenGenerateInfoForm' })

const props = defineProps<{
  table?: CodegenTableRespVO // 表定义，由编辑页加载后传入
  columns?: CodegenColumnRespVO[] // 字段定义，用于选择主子表、树表的关联字段
}>()

const formRef = ref<FormInstance>()
const formData = ref<CodegenTableRespVO>(createEmptyCodegenTableRespVO())
const { required } = useValidator()
const rules = reactive({
  templateType: [required()],
  frontType: [required()],
  scene: [required()],
  moduleName: [required()],
  businessName: [required()],
  businessPackage: [required()],
  className: [required()],
  classComment: [required()],
  masterTableId: [required()],
  subJoinColumnId: [required()],
  subJoinMany: [required()],
  treeParentColumnId: [required()],
  treeNameColumnId: [required()]
})
const tables = ref<CodegenTableRespVO[]>([]) // 同数据源的表定义，用于选择主表

/** 校验表单，失败时返回 false */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 同步父页面传入的表定义，并加载同数据源的表定义 */
watch(
  () => props.table,
  async (table) => {
    if (!table) {
      return
    }
    formData.value = table
    if (table.dataSourceConfigId >= 0) {
      tables.value = await getCodegenTableList(formData.value.dataSourceConfigId)
    }
  },
  {
    deep: true,
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <ElForm ref="formRef" :model="formData" :rules="rules" label-width="150px">
    <ElRow>
      <ElCol :span="12">
        <ElFormItem label="生成模板" prop="templateType">
          <ElSelect v-model="formData.templateType">
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_CODEGEN_TEMPLATE_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem label="前端类型" prop="frontType">
          <ElSelect v-model="formData.frontType">
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_CODEGEN_FRONT_TYPE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>

      <ElCol :span="12">
        <ElFormItem label="生成场景" prop="scene">
          <ElSelect v-model="formData.scene">
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_CODEGEN_SCENE)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem>
          <template #label>
            <span>
              上级菜单
              <ElTooltip content="分配到指定菜单下，例如 系统管理" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <MenuSelect v-model="formData.parentMenuId" placeholder="请选择系统菜单" />
        </ElFormItem>
      </ElCol>

      <!--      <el-col :span="12">-->
      <!--        <el-form-item prop="packageName">-->
      <!--          <span slot="label">-->
      <!--            生成包路径-->
      <!--            <el-tooltip content="生成在哪个java包下，例如 com.ruoyi.system" placement="top">-->
      <!--              <i class="el-icon-question"></i>-->
      <!--            </el-tooltip>-->
      <!--          </span>-->
      <!--          <el-input v-model="formData.packageName" />-->
      <!--        </el-form-item>-->
      <!--      </el-col>-->

      <ElCol :span="12">
        <ElFormItem prop="moduleName">
          <template #label>
            <span>
              模块名
              <ElTooltip
                content="模块名，即一级目录，例如 system、infra、tool 等等"
                placement="top"
              >
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElInput v-model="formData.moduleName" />
        </ElFormItem>
      </ElCol>

      <ElCol :span="12">
        <ElFormItem prop="businessName">
          <template #label>
            <span>
              业务名
              <ElTooltip
                content="业务名，即二级目录，例如 user、permission、dict 等等"
                placement="top"
              >
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElInput v-model="formData.businessName" />
        </ElFormItem>
      </ElCol>

      <!--      <el-col :span="12">-->
      <!--        <el-form-item prop="businessPackage">-->
      <!--          <span slot="label">-->
      <!--            业务包-->
      <!--            <el-tooltip content="业务包，自定义二级目录。例如说，我们希望将 dictType 和 dictData 归类成 dict 业务" placement="top">-->
      <!--              <i class="el-icon-question"></i>-->
      <!--            </el-tooltip>-->
      <!--          </span>-->
      <!--          <el-input v-model="formData.businessPackage" />-->
      <!--        </el-form-item>-->
      <!--      </el-col>-->

      <ElCol :span="12">
        <ElFormItem prop="className">
          <template #label>
            <span>
              类名称
              <ElTooltip
                content="类名称（首字母大写），例如SysUser、SysMenu、SysDictData 等等"
                placement="top"
              >
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElInput v-model="formData.className" />
        </ElFormItem>
      </ElCol>

      <ElCol :span="12">
        <ElFormItem prop="classComment">
          <template #label>
            <span>
              类描述
              <ElTooltip content="用作类描述，例如 用户" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElInput v-model="formData.classComment" />
        </ElFormItem>
      </ElCol>
    </ElRow>

    <!-- 树表信息 -->
    <ElRow v-if="formData.templateType == 2">
      <ElCol :span="24">
        <h4 class="form-header">树表信息</h4>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="treeParentColumnId">
          <template #label>
            <span>
              父编号字段
              <ElTooltip content="树显示的父编码字段名， 如：parent_Id" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElSelect v-model="formData.treeParentColumnId" placeholder="请选择">
            <ElOption
              v-for="(column, index) in props.columns"
              :key="index"
              :label="column.columnName + '：' + column.columnComment"
              :value="column.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="treeNameColumnId">
          <template #label>
            <span>
              树名称字段
              <ElTooltip content="树节点的显示名称字段名， 如：dept_name" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElSelect v-model="formData.treeNameColumnId" placeholder="请选择">
            <ElOption
              v-for="(column, index) in props.columns"
              :key="index"
              :label="column.columnName + '：' + column.columnComment"
              :value="column.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
    </ElRow>

    <!-- 主表信息 -->
    <ElRow v-if="formData.templateType == 15">
      <ElCol :span="24">
        <h4 class="form-header">主表信息</h4>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="masterTableId">
          <template #label>
            <span>
              关联的主表
              <ElTooltip content="关联主表（父表）的表名， 如：system_user" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElSelect v-model="formData.masterTableId" placeholder="请选择">
            <ElOption
              v-for="(table0, index) in tables"
              :key="index"
              :label="table0.tableName + '：' + table0.tableComment"
              :value="table0.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="subJoinColumnId">
          <template #label>
            <span>
              子表关联的字段
              <ElTooltip content="子表关联的字段， 如：user_id" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElSelect v-model="formData.subJoinColumnId" placeholder="请选择">
            <ElOption
              v-for="(column, index) in props.columns"
              :key="index"
              :label="column.columnName + '：' + column.columnComment"
              :value="column.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="subJoinMany">
          <template #label>
            <span>
              关联关系
              <ElTooltip content="主表与子表的关联关系" placement="top">
                <Icon icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElRadioGroup v-model="formData.subJoinMany" placeholder="请选择">
            <ElRadio :value="true">一对多</ElRadio>
            <ElRadio :value="false">一对一</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
      </ElCol>
    </ElRow>
  </ElForm>
</template>
