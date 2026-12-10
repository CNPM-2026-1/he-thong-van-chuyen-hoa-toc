import { useState } from 'react';
import { Card, Typography } from 'antd';
import { useCrud } from './useCrud';
import CrudTable from './CrudTable';
import CrudFormModal from './CrudFormModal';
import { invalidateLookup } from './RefLabel';

// Một trang danh mục hoàn chỉnh chỉ cần khai báo: tên, resource, cột bảng, ô trong form.
// toForm/toApi: chuyển đổi giữa dữ liệu API và giá trị form (ví dụ chuỗi ISO <-> dayjs).
export default function CrudPage({
  title,
  resource,
  entityLabel = 'mục',
  columns,
  fields,
  searchPlaceholder,
  toForm = (r) => r,
  toApi = (v) => v,
  toolbar, // (crud) => ô lọc riêng của trang
  extraActions, // (record, crud) => nút thao tác riêng
  canEdit,
  canDelete,
}) {
  const crud = useCrud(resource);
  const [modal, setModal] = useState({ open: false, record: null });
  const close = () => setModal({ open: false, record: null });
  const isEdit = !!modal.record;
  // createOnly: ô chỉ dùng khi tạo mới (backend không cho sửa, ví dụ mật khẩu ban đầu của tài khoản)
  const visibleFields = fields.filter((f) => !(isEdit && f.createOnly));

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>
        {title}
      </Typography.Title>
      <Card>
        <CrudTable
          columns={columns}
          items={crud.items}
          total={crud.total}
          loading={crud.loading}
          query={crud.query}
          onPageChange={crud.setPage}
          onSearch={crud.setKeyword}
          onAdd={() => setModal({ open: true, record: null })}
          onEdit={(record) => setModal({ open: true, record })}
          onDelete={async (record) => {
            await crud.remove(record.id);
            invalidateLookup(resource);
          }}
          searchPlaceholder={searchPlaceholder}
          toolbar={toolbar?.(crud)}
          extraActions={extraActions && ((r) => extraActions(r, crud))}
          canEdit={canEdit}
          canDelete={canDelete}
          addLabel={`Thêm ${entityLabel}`}
        />
      </Card>
      <CrudFormModal
        open={modal.open}
        title={isEdit ? `Sửa ${entityLabel}` : `Thêm ${entityLabel}`}
        fields={visibleFields}
        record={modal.record ? toForm(modal.record) : null}
        onCancel={close}
        onSubmit={async (values) => {
          await crud.save(modal.record?.id, toApi(values, isEdit));
          invalidateLookup(resource);
          close();
        }}
      />
    </>
  );
}
