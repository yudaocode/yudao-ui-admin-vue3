<!-- 随机大题面板：编辑大题标题与抽题规则，并展示每条规则的可用题量 -->
<script lang="ts" setup>
import type { ComposeRule, ComposeSection } from './section'

import type { ExamPaperRuleStockRespVO } from '@/api/exam/paper'

import { DICT_TYPE, ExamCategoryTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { ExamBankSelect } from '@/views/exam/bank/components'
import { ExamCategorySelect } from '@/views/exam/category/components'

import { createRule } from './section'

defineOptions({ name: 'ExamPaperRulePanel' })

defineProps<{
  editable: boolean // 是否可编辑：草稿且有更新权限
  disabled: boolean // 是否禁用操作：保存、发布中
  stockMap: Map<ComposeRule, ExamPaperRuleStockRespVO> // 抽题规则与可用题量的映射；规则未填写完整时没有
}>()

const section = defineModel<ComposeSection>('section', { required: true }) // 当前编辑的随机大题
</script>

<template>
  <div class="mb-15px flex flex-wrap items-center gap-10px">
    <ElInput
      v-model="section.title"
      :disabled="disabled"
      :maxlength="100"
      class="!w-300px"
      placeholder="请输入大题标题"
    />
    <DictTag :type="DICT_TYPE.EXAM_PAPER_MODE" :value="section.mode" />
    <ElButton
      v-if="editable"
      :disabled="disabled"
      type="primary"
      plain
      @click="section.rules.push(createRule())"
    >
      新增规则
    </ElButton>
  </div>

  <ElTable :data="section.rules">
    <ElTableColumn label="题库" min-width="144">
      <template #default="scope">
        <ExamBankSelect
          v-if="editable"
          v-model="scope.row.bankId"
          :clearable="false"
          :disabled="disabled"
        />
        <span v-else>{{ scope.row.bankName }}</span>
      </template>
    </ElTableColumn>
    <ElTableColumn label="知识点" min-width="120">
      <template #default="scope">
        <ExamCategorySelect
          v-if="editable"
          v-model="scope.row.knowledgeId"
          :disabled="disabled"
          :type="ExamCategoryTypeEnum.KNOWLEDGE"
          placeholder="不限"
        />
        <span v-else>{{ scope.row.knowledgeName || '不限' }}</span>
      </template>
    </ElTableColumn>
    <ElTableColumn label="题型" width="116">
      <template #default="scope">
        <ElSelect v-model="scope.row.questionType" :disabled="disabled">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="难度" width="100">
      <template #default="scope">
        <ElSelect v-model="scope.row.difficulty" :disabled="disabled" clearable placeholder="不限">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_QUESTION_DIFFICULTY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </template>
    </ElTableColumn>
    <ElTableColumn label="抽题数" width="104">
      <template #default="scope">
        <ElInputNumber
          v-model="scope.row.questionCount"
          :disabled="disabled"
          :min="1"
          :max="300"
          :precision="0"
          class="!w-80px"
          controls-position="right"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn label="每题分值" width="119">
      <template #default="scope">
        <ElInputNumber
          v-model="scope.row.score"
          :disabled="disabled"
          :min="0.01"
          :max="1000"
          :precision="2"
          class="!w-95px"
          controls-position="right"
        />
      </template>
    </ElTableColumn>
    <ElTableColumn v-if="editable" label="可用题量" align="center" width="96">
      <template #default="scope">
        <ElTooltip
          v-if="stockMap.get(scope.row)"
          :content="`符合条件 ${stockMap.get(scope.row)!.totalCount} 题，扣除固定题与重叠规则后可用 ${stockMap.get(scope.row)!.availableCount} 题`"
        >
          <ElTag :type="stockMap.get(scope.row)!.enough ? 'success' : 'danger'" disable-transitions>
            余 {{ stockMap.get(scope.row)!.availableCount }} 题
          </ElTag>
        </ElTooltip>
      </template>
    </ElTableColumn>
    <ElTableColumn v-if="editable" label="操作" align="center" width="60">
      <template #default="scope">
        <ElButton
          :disabled="disabled"
          link
          type="danger"
          @click="section.rules.splice(scope.$index, 1)"
        >
          删除
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
