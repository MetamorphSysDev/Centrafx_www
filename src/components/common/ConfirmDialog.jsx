import Modal from '@/components/common/Modal';
import Button from '@/components/common/Button';
import { resolveCopy } from '@/utils/helpers/copy';

function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'common.confirm',
  cancelLabel = 'common.cancel',
  onConfirm,
  onCancel,
  danger = false,
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="confirm-dialog__message">
        {typeof message === 'string' ? resolveCopy(message) : message}
      </p>
    </Modal>
  );
}

export default ConfirmDialog;