import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import clsx from 'clsx';
import { resolveCopy } from '@/utils/helpers/copy';

function FileDropzone({ onFiles, accept, maxSize, label = 'common.create', className = '' }) {
  const onDrop = useCallback(
    (accepted) => {
      if (accepted?.length) onFiles?.(accepted);
    },
    [onFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept,
    maxSize,
    multiple: false,
  });

  return (
    <div
      {...getRootProps()}
      className={clsx('file-dropzone', isDragActive && 'file-dropzone--active', className)}
    >
      <input {...getInputProps()} />
      <p>{resolveCopy(label)}</p>
    </div>
  );
}

export default FileDropzone;