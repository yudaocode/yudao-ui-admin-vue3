<!-- 租户套餐新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules, TreeInstance } from 'element-plus'

import type { TenantPackageSaveReqVO } from '@/api/system/tenant/package'

import { getSimpleMenuList } from '@/api/system/menu'
import {
  createTenantPackage,
  getTenantPackage,
  updateTenantPackage
} from '@/api/system/tenant/package'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { defaultProps, handleTree } from '@/utils/tree'

defineOptions({ name: 'SystemTenantPackageForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}租户套餐`)
const formLoading = ref(false)
const formData = ref<Partial<TenantPackageSaveReqVO>>(buildDefaultData())
const formRules = reactive<FormRules<TenantPackageSaveReqVO>>({
  name: [{ required: true, message: '套餐名不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  menuIds: [{ required: true, message: '关联的菜单编号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()
const menuOptions = ref<any[]>([])
const menuExpand = ref(false)
const treeRef = ref<TreeInstance>()
const treeNodeAll = ref(false)

/** 构建表单默认值，含数组字段，每次返回新对象 */
function buildDefaultData(): Partial<TenantPackageSaveReqVO> {
  return {
    name: undefined,
    remark: undefined,
    menuIds: [],
    status: CommonStatusEnum.ENABLE
  }
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  // 先加载菜单树，否则下面 setChecked 找不到节点
  menuOptions.value = handleTree(await getSimpleMenuList())
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getTenantPackage(id)
    formData.value = data
    // 勾选套餐已有的菜单
    data.menuIds.forEach((menuId: number) => {
      treeRef.value!.setChecked(menuId, true, false)
    })
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value || !treeRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as TenantPackageSaveReqVO
    data.menuIds = [
      ...(treeRef.value.getCheckedKeys(false) as number[]),
      ...(treeRef.value.getHalfCheckedKeys() as number[])
    ]
    if (data.id) {
      await updateTenantPackage(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createTenantPackage(data)
      message.success(t('common.createSuccess'))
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
  treeNodeAll.value = false
  menuExpand.value = false
  formData.value = buildDefaultData()
  treeRef.value?.setCheckedNodes([])
  formRef.value?.clearValidate()
}

/** 全选或全不选菜单 */
function handleCheckedTreeNodeAll() {
  treeRef.value!.setCheckedNodes(treeNodeAll.value ? menuOptions.value : [])
}

/** 展开或折叠全部菜单 */
function handleCheckedTreeExpand() {
  const nodes = treeRef.value?.store.nodesMap
  for (let node in nodes) {
    if (nodes[node].expanded === menuExpand.value) {
      continue
    }
    nodes[node].expanded = menuExpand.value
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="套餐名" prop="name">
        <el-input v-model="formData.name" placeholder="请输入套餐名" />
      </el-form-item>
      <el-form-item label="菜单权限">
        <el-card class="w-full h-400px !overflow-y-scroll" shadow="never">
          <template #header>
            全选/全不选:
            <el-switch
              v-model="treeNodeAll"
              active-text="是"
              inactive-text="否"
              inline-prompt
              @change="handleCheckedTreeNodeAll"
            />
            全部展开/折叠:
            <el-switch
              v-model="menuExpand"
              active-text="展开"
              inactive-text="折叠"
              inline-prompt
              @change="handleCheckedTreeExpand"
            />
          </template>
          <el-tree
            ref="treeRef"
            :data="menuOptions"
            :props="defaultProps"
            empty-text="加载中，请稍候"
            node-key="id"
            show-checkbox
          />
        </el-card>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
