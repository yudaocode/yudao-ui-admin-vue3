import type { SurveyRespVO } from '@/api/survey/survey'

import { SurveyStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { canWriteSurvey, isSurveyOwner } from '@/views/survey/utils'

/** 问卷行操作标识 */
export type SurveyCommand =
  | 'collaborator'
  | 'copy'
  | 'data'
  | 'delete'
  | 'design'
  | 'export'
  | 'move'
  | 'pause'
  | 'publish'
  | 'publish-check'
  | 'purge'
  | 'restore'
  | 'resume'
  | 'save-template'
  | 'transfer'
  | 'update'
  | 'version'

/** 问卷行操作 */
export interface SurveyAction {
  command: SurveyCommand
  label: string
  danger?: boolean
  disabledReason?: string // 不可操作的原因，为空表示可操作
  primary?: boolean // 是否直接展示，其余收进「更多」
}

/**
 * 计算问卷可用的行操作
 *
 * @param recycled 是否回收站视图
 * @returns 同时满足菜单权限与问卷权限级别的操作
 */
// TODO @AI：我们项目里，是不是一般不这么搞噢？检查下；
export function getSurveyActions(row: SurveyRespVO, recycled: boolean): SurveyAction[] {
  const { permissionLevel, status } = row
  const owner = isSurveyOwner(permissionLevel)
  const writable = canWriteSurvey(permissionLevel)
  const allActions: (SurveyAction & { visible: boolean })[] = recycled
    ? [
        {
          command: 'restore',
          label: '恢复',
          primary: true,
          visible: owner && checkPermi(['survey:survey:delete'])
        },
        {
          command: 'purge',
          label: '彻底删除',
          primary: true,
          danger: true,
          visible: owner && checkPermi(['survey:survey:delete'])
        }
      ]
    : [
        {
          command: 'design',
          label: '设计',
          primary: true,
          visible: writable && checkPermi(['survey:survey:update'])
        },
        {
          command: 'publish',
          label: '投放',
          primary: true,
          visible: writable && checkPermi(['survey:survey:query'])
        },
        {
          command: 'data',
          label: '数据',
          primary: true,
          visible: checkPermi(['survey:answer:query']),
          disabledReason: row.version ? undefined : '尚未发布，暂无数据'
        },
        {
          command: 'publish-check',
          label: row.version ? '发布新版本' : '发布',
          visible: writable && checkPermi(['survey:survey:publish']),
          disabledReason: row.version && !row.hasUnpublishedChange ? '没有未发布的修改' : undefined
        },
        {
          command: 'pause',
          label: '暂停收集',
          visible:
            status === SurveyStatusEnum.COLLECTING &&
            writable &&
            checkPermi(['survey:survey:publish'])
        },
        {
          command: 'resume',
          label: '继续收集',
          visible:
            status === SurveyStatusEnum.PAUSED && writable && checkPermi(['survey:survey:publish'])
        },
        {
          command: 'update',
          label: '编辑信息',
          visible: writable && checkPermi(['survey:survey:update'])
        },
        {
          command: 'version',
          label: '版本历史',
          visible: writable && checkPermi(['survey:survey:query']),
          disabledReason: row.version ? undefined : '尚未发布，没有历史版本'
        },
        {
          command: 'copy',
          label: '复制问卷',
          visible: writable && checkPermi(['survey:survey:create'])
        },
        {
          command: 'save-template',
          label: '存为模板',
          visible: writable && checkPermi(['survey:template:create'])
        },
        {
          command: 'export',
          label: '导出 JSON',
          visible: writable && checkPermi(['survey:survey:update'])
        },
        {
          command: 'move',
          label: '移动到分组',
          visible: writable && checkPermi(['survey:survey:update'])
        },
        {
          command: 'collaborator',
          label: '协作者',
          visible: owner && checkPermi(['survey:permission:manage'])
        },
        {
          command: 'transfer',
          label: '转交负责人',
          visible: owner && checkPermi(['survey:survey:update'])
        },
        {
          command: 'delete',
          label: '删除',
          danger: true,
          visible: owner && checkPermi(['survey:survey:delete']),
          disabledReason:
            status === SurveyStatusEnum.COLLECTING ? '收集中的问卷须先暂停' : undefined
        }
      ]
  return allActions
    .filter((item) => item.visible)
    .map(({ command, label, danger, disabledReason, primary }) => ({
      command,
      label,
      danger,
      disabledReason,
      primary
    }))
}
