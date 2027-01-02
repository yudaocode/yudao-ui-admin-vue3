import type { Ref } from 'vue'

import type { SurveyMemberAnswer, SurveyQuestion } from '@/api/survey/types'
import type { SurveyRenderContext } from '../context'
import type { SurveySheetOption } from '../types'

import { computed } from 'vue'

import { isIdType, parseId } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'
import { handleTree } from '@/utils/tree'

import { getMemberText, getProp, normalizeAnswer, SURVEY_MEMBER_TYPES } from '../../schema'

/** 成员、部门题的选项与选中项；选项值统一为编号字符串 */
export function useMember(
  question: () => SurveyQuestion,
  modelValue: Ref<any>,
  { depts, t, users }: SurveyRenderContext
) {
  const isMember = computed(() => SURVEY_MEMBER_TYPES.includes(question().type))
  const isUser = computed(() => question().type === SurveyQuestionTypeEnum.USER_SELECT)
  const memberName = computed(() => (isUser.value ? t('member') : t('dept')))
  const memberMultiple = computed(() => getProp(question(), 'multiple') === true)
  const memberState = computed(() => (isUser.value ? users.state.value : depts.state.value))
  const memberAvailable = computed(() =>
    isUser.value ? users.available.value : depts.available.value
  )

  const answer = computed<SurveyMemberAnswer | null>(() =>
    isMember.value ? normalizeAnswer(question(), modelValue.value) : null
  )
  const memberValues = computed(() => (answer.value?.ids ?? []).map(String))
  const memberText = computed(() => getMemberText(answer.value))

  const deptMap = computed(() => new Map(depts.list.value.map((dept) => [dept.id, dept])))
  const listOptions = computed<SurveySheetOption[]>(() =>
    isUser.value
      ? users.list.value.map((user) => ({
          value: String(user.id),
          label: user.nickname,
          tip: user.deptName ?? ''
        }))
      : depts.list.value.map((dept) => ({
          value: String(dept.id),
          label: dept.name,
          tip: getDeptPath(dept.parentId)
        }))
  )
  const missingOptions = computed<SurveySheetOption[]>(() => {
    const values = new Set(listOptions.value.map((option) => option.value))
    return memberValues.value
      .map((value, index) => ({ value, label: answer.value?.names[index] || value }))
      .filter((option) => !values.has(option.value))
  }) // 已选但不在列表中的成员或部门，如列表未加载、已停用，按作答时的名称展示
  const memberOptions = computed(() => [...missingOptions.value, ...listOptions.value])
  const userOptions = computed(() =>
    memberOptions.value.map(({ label, tip, value }) => ({
      value,
      label: tip ? `${label}（${tip}）` : label
    }))
  ) // 桌面端下拉框的成员，名称带部门以区分重名
  const deptTree = computed(() =>
    handleTree(
      depts.list.value.map((dept) => ({
        id: String(dept.id),
        name: dept.name,
        parentId: String(dept.parentId)
      }))
    )
  )
  const deptCache = computed(() =>
    missingOptions.value.map(({ label, value }) => ({
      value,
      currentLabel: label,
      isDisabled: false
    }))
  ) // 不在部门树中的已选部门

  /** 获取部门的完整路径 */
  function getDeptPath(id: number): string {
    const names: string[] = []
    const visited = new Set<number>()
    let dept = deptMap.value.get(id)
    while (dept && !visited.has(dept.id)) {
      visited.add(dept.id)
      names.unshift(dept.name)
      dept = deptMap.value.get(dept.parentId)
    }
    return names.join('/')
  }

  /** 加载可选的成员或部门 */
  function loadMembers() {
    return isUser.value ? users.load() : depts.load()
  }

  /** 更新选中项，同时保存当前名称 */
  function updateMembers(value: unknown) {
    const ids = (Array.isArray(value) ? value : [value]).map((item) => parseId(item))
    const validIds = ids.filter(isIdType)
    const names = new Map(memberOptions.value.map((option) => [option.value, option.label]))
    modelValue.value =
      validIds.length > 0
        ? { ids: validIds, names: validIds.map((id) => names.get(String(id)) ?? '') }
        : undefined
  }

  return {
    isMember,
    isUser,
    memberName,
    memberMultiple,
    memberState,
    memberAvailable,
    memberValues,
    memberText,
    memberOptions,
    userOptions,
    deptTree,
    deptCache,
    loadMembers,
    updateMembers
  }
}
