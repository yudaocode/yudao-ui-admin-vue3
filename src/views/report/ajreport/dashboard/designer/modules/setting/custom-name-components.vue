<script lang="ts" setup>
import { nameMap } from '@/views/report/ajreport/dashboard/components/core/maps/world-name-map'

defineOptions({ name: 'CustomNameComponents' })

const props = defineProps<{
  formData?: any[]
}>()
const emit = defineEmits<{
  'update:formData': [value?: any[]]
  change: [value?: any[]]
}>()

const country = ref('')
const name = ref('')
const dialogVisible = ref(false)
const flag = ref(true) // true 新增， false 编辑
const indexEditor = ref(-1) // 编辑第几个数据

/** 回传修改后的数组 */
function emitFormData() {
  emit('update:formData', props.formData)
  emit('change', props.formData)
}

/** 弹出框关闭 */
function handleClose() {
  dialogVisible.value = false
  country.value = ''
  name.value = ''
}

/** 新增 */
function handleAddClick() {
  country.value = ''
  name.value = ''
  flag.value = true
  dialogVisible.value = true
}

/** 确定 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push({ country: country.value, name: name.value })
  } else {
    // 编辑
    props.formData![indexEditor.value].country = country.value
    props.formData![indexEditor.value].name = name.value
  }
  dialogVisible.value = false
  emitFormData()
}

/** 编辑 */
function handleEditorClick(index, row) {
  flag.value = false
  country.value = row.country
  name.value = row.name
  dialogVisible.value = true
  indexEditor.value = index
}

/** 移除别名 */
function handleRemove(index) {
  props.formData!.splice(index, 1)
  emitFormData()
}
</script>

<template>
  <div>
    <ElButton type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn prop="country" label="国家" align="center" />
      <ElTableColumn prop="name" label="别名" align="center" />
      <ElTableColumn label="操作" align="center" min-width="100">
        <template #default="scope">
          <span class="editor" @click="handleEditorClick(scope.$index, scope.row)"> 编辑 </span>
          <ElDivider direction="vertical" />
          <span class="editor" @click="handleRemove(scope.$index)"> 删除 </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog title="新增" v-model="dialogVisible" width="30%" :before-close="handleClose">
      <ElForm @submit.prevent>
        <ElFormItem label="国家">
          <ElSelect v-model="country" class="!w-200px" placeholder="请选择国家" size="small">
            <ElOption v-for="(item, index) in Object.values(nameMap)" :key="index" :value="item">
              {{ item }}
            </ElOption>
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="别名">
          <ElInput v-model="name" class="!w-200px" placeholder="请输入别名" size="small" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="dialogVisible = false">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">确 定</ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>
