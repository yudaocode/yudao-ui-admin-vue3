import type { TableInstance } from 'element-plus'
import type { TableColumn, TableSetProps } from './types'

export { default as Table } from './table.vue'
export { default as TableColumnSetting } from './table-column-setting.vue'
export { default as TableSelectForm } from './table-select-form.vue'

export type {
  ColumnFixed,
  Pagination,
  TableColumn,
  TableProps,
  TableSetProps,
  TableSetPropsType,
  TableSlotDefault
} from './types'

export interface TableExpose {
  setProps: (props: Recordable) => void
  setColumn: (columnProps: TableSetProps[], columnsChildren?: TableColumn[]) => void
  addColumn: (column: TableColumn, index?: number) => void
  delColumn: (field: string) => void
  selections: Recordable[]
  elTableRef: TableInstance
}
