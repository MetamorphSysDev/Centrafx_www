import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

function FileDropzone({
  onFiles,
  accept,
  maxSize,
  label = 'uploads.dropHint',
  helpText,
  disabled = false,
  previewUrl,
  onClear,
  className = '',
  error,
}) {
  const onDrop = useCallback(
    (accepted) => {
      if (accepted?.length) onFiles?.(accepted);
    },
    [onFiles]
  );

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
    disabled,
  });

  const rejectionMessage = fileRejections?.[0]?.errors?.[0]?.message;

  return (
    <div className={clsx('file-dropzone-field', className)}>
      {previewUrl ? (
        <div className="file-dropzone-preview">
          <img src={previewUrl} alt="" className="file-dropzone-preview__image" />
          {onClear ? (
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClear} disabled={disabled}>
              {resolveCopy('uploads.remove')}
            </button>
          ) : null}
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={clsx(
            'file-dropzone',
            isDragActive && 'file-dropzone--active',
            disabled && 'file-dropzone--disabled',
            (error || rejectionMessage) && 'file-dropzone--error'
          )}
        >
          <input {...getInputProps()} />
          <p className="file-dropzone__title">{resolveCopy(label)}</p>
          {helpText ? <p className="file-dropzone__help">{resolveCopy(helpText)}</p> : null}
        </div>
      )}
      {error ? <p className="form-field__error">{resolveCopy(error)}</p> : null}
      {!error && rejectionMessage ? (
        <p className="form-field__error">{rejectionMessage}</p>
      ) : null}
    </div>
  );
}

export default FileDropzone;
