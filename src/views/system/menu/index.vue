<!-- 菜单树表页 -->
<script lang="tsx" setup>
import type { Column, FormInstance } from 'element-plus'
import type { VNode } from 'vue'

import type { MenuListReqVO, MenuRespVO } from '@/api/system/menu'

import { ElButton, ElSwitch, TableV2FixedDir } from 'element-plus'

import { deleteMenu, getMenuList, updateMenu } from '@/api/system/menu'
import { DictTag } from '@/components/dict-tag'
import { Icon } from '@/components/icon'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'
import { handleTree } from '@/utils/tree'

import MenuForm from './modules/form.vue'

defineOptions({ name: 'SystemMenu' })

const { wsCache } = useCache()
const { t } = useI18n()
const message = useMessage()

const loading = ref(true)
const list = ref<MenuRespVO[]>([])
const queryParams = reactive<MenuListReqVO>({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const isExpandAll = ref(false) // 是否展开，默认全部折叠
const expandedRowKeys = ref<number[]>([])
const formRef = ref<InstanceType<typeof MenuForm>>()
const menuStatusUpdating = ref<Record<number, boolean>>({}) // 菜单状态更新中的映射，key 为菜单编号，value 为是否更新中

/** 虚拟列表表格的列（Column<T> 的 T 为单元格数据 cellData 的类型，各列取自 MenuRespVO 不同字段） */
const columns: Column<MenuRespVO[keyof MenuRespVO]>[] = [
  {
    key: 'name',
    title: '菜单名称',
    dataKey: 'name',
    width: 250,
    fixed: TableV2FixedDir.LEFT
  },
  {
    key: 'icon',
    title: '图标',
    dataKey: 'icon',
    width: 100,
    align: 'center',
    cellRenderer: ({ cellData: icon }) => (
      <Icon icon={typeof icon === 'string' ? icon : undefined} />
    )
  },
  {
    key: 'sort',
    title: '排序',
    dataKey: 'sort',
    width: 60
  },
  {
    key: 'permission',
    title: '权限标识',
    dataKey: 'permission',
    width: 300
  },
  {
    key: 'component',
    title: '组件路径',
    dataKey: 'component',
    width: 500
  },
  {
    key: 'componentName',
    title: '组件名称',
    dataKey: 'componentName',
    width: 200
  },
  {
    key: 'status',
    title: '状态',
    dataKey: 'status',
    width: 60,
    fixed: TableV2FixedDir.RIGHT,
    cellRenderer: ({ rowData }) => {
      // 检查权限
      if (!checkPermi(['system:menu:update'])) {
        return <DictTag type={DICT_TYPE.COMMON_STATUS} value={rowData.status} />
      }

      // 如果有权限，渲染 ElSwitch
      return (
        <ElSwitch
          v-model={rowData.status}
          active-value={CommonStatusEnum.ENABLE}
          inactive-value={CommonStatusEnum.DISABLE}
          loading={menuStatusUpdating.value[rowData.id]}
          class="ml-4px"
          onChange={(val) => {
            // active/inactive-value 均为数字状态（0 开启、1 禁用），收窄 change 的联合类型
            if (typeof val === 'number') {
              handleStatusChanged(rowData, val)
            }
          }}
        />
      )
    }
  },
  {
    key: 'operations',
    title: '操作',
    align: 'center',
    width: 160,
    fixed: TableV2FixedDir.RIGHT,
    cellRenderer: ({ rowData }) => {
      // 定义按钮列表
      const buttons: VNode[] = []

      // 检查权限并添加按钮
      if (checkPermi(['system:menu:update'])) {
        buttons.push(
          <ElButton key="edit" link type="primary" onClick={() => handleForm(rowData.id)}>
            修改
          </ElButton>
        )
      }
      if (checkPermi(['system:menu:create'])) {
        buttons.push(
          <ElButton
            key="create"
            link
            type="primary"
            onClick={() => handleForm(undefined, rowData.id)}
          >
            新增
          </ElButton>
        )
      }
      if (checkPermi(['system:menu:delete'])) {
        buttons.push(
          <ElButton key="delete" link type="danger" onClick={() => handleDelete(rowData.id)}>
            删除
          </ElButton>
        )
      }
      // 如果没有权限，返回空内容（cellRenderer 需返回 VNode）
      if (buttons.length === 0) {
        return <></>
      }
      // 渲染按钮列表
      return <>{buttons}</>
    }
  }
]

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMenuList(queryParams)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑菜单 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除菜单 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMenu(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 展开或折叠全部菜单 */
function handleToggleExpandAll() {
  // 只切换顶层菜单的展开状态
  expandedRowKeys.value = isExpandAll.value ? [] : list.value.map((item) => item.id)
  isExpandAll.value = !isExpandAll.value
}

/** 刷新菜单缓存 */
async function handleRefreshMenuCache() {
  try {
    await message.confirm('即将更新缓存刷新浏览器！', '刷新菜单缓存')
    // 清空，从而触发刷新
    wsCache.delete(CACHE_KEY.USER)
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    // 刷新浏览器
    location.reload()
  } catch {}
}

/** 开启或关闭菜单 */
async function handleStatusChanged(menu: MenuRespVO, val: number) {
  menuStatusUpdating.value[menu.id] = true
  try {
    // 发起更新状态
    menu.status = val
    await updateMenu(menu)
  } finally {
    menuStatusUpdating.value[menu.id] = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="功能权限" url="https://doc.iocoder.cn/resource-permission" />
  <DocAlert title="菜单路由" url="https://doc.iocoder.cn/vue3/route/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="菜单名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入菜单名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择菜单状态"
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
        <el-button v-hasPermi="['system:menu:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
        <el-button plain type="danger" @click="handleToggleExpandAll">
          <Icon class="mr-5px" icon="ep:sort" />
          展开/折叠
        </el-button>
        <el-button plain @click="handleRefreshMenuCache">
          <Icon class="mr-5px" icon="ep:refresh" />
          刷新菜单缓存
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-auto-resizer>
      <template #default="{ width }">
        <el-table-v2
          v-model:expanded-row-keys="expandedRowKeys"
          :columns="columns"
          :data="list"
          :expand-column-key="String(columns[0].key)"
          :height="1000"
          :width="width"
          fixed
          row-key="id"
        />
      </template>
    </el-auto-resizer>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <MenuForm ref="formRef" @success="handleRefresh" />
</template>
