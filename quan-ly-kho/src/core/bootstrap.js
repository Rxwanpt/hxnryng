export function createDefaultState() {
  return {
    warehouses: [
      {
        id: 'wh_chinh',
        code: 'KHO-CHINH',
        name: 'Kho chính',
        address: '',
        manager: '',
        note: '',
        active: true,
      },
    ],
    products: [],
    partners: [],
    documents: [],
    auditLogs: [],
  };
}
