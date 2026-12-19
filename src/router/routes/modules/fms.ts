import { Layout } from '@/utils/router-helper'

const routes: AppRouteRecordRaw[] = [
  {
    path: '/fms/auxiliary',
    component: Layout,
    name: 'FmsAuxiliaryRoot',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'type/item/:auxiliaryTypeId',
        redirect: (to) => ({
          path: '/fms/config/auxiliary',
          query: { auxiliaryTypeId: to.params.auxiliaryTypeId }
        }),
        name: 'FmsAuxiliaryItem',
        meta: {
          title: '辅助核算项目',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: '',
          activeMenu: '/fms/config/auxiliary'
        }
      }
    ]
  },
  {
    path: '/fms/voucher-template',
    component: Layout,
    name: 'FmsVoucherTemplateRoot',
    meta: {
      hidden: true
    },
    children: [
      {
        path: 'edit',
        component: () => import('@/views/fms/voucher/create/index.vue'),
        name: 'FmsVoucherTemplateEdit',
        meta: {
          title: '编辑凭证模板',
          noCache: true,
          hidden: true,
          canTo: true,
          icon: 'ep:edit',
          activeMenu: '/fms/config/voucher-template'
        }
      }
    ]
  }
]

export default routes
