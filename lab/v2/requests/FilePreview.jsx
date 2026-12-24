import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Eye, X, Download } from 'lucide-react';
import { useLanguage } from '../i18n.js';
import { jdLabels, readJD } from './parse.js';
import './builder.css';
export function Popup({ title, close, children, drawer = false }) {
  const ref = useRef();
  const { tr } = useLanguage();
  useEffect(() => {
    const node = ref.current;
    node.showModal();
    return () => node.close();
  }, []);
  return createPortal(
    <dialog
      aria-label={title}
      ref={ref}
      className={'jdPopup' + (drawer ? ' jdDrawer' : '')}
      onCancel={(e) => {
        e.preventDefault();
        e.stopPropagation();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="jdHead">
          <h2>{title}</h2>
          <button type="button" aria-label={tr('Close')} onClick={close}>
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>,
    document.body,
  );
}
export function FilePreview({ file, t }) {
  const { tr } = useLanguage();
  const [open, set] = useState(false),
    [raw, source] = useState(false),
    [url, link] = useState('');
  const pdf = /\.pdf$/i.test(file.name);
  useEffect(() => {
    const bytes =
      typeof file.bytes === 'string'
        ? Uint8Array.from(atob(file.bytes), (c) => c.charCodeAt(0))
        : file.bytes || file.text;
    const u = URL.createObjectURL(
      new Blob([bytes], { type: pdf ? 'application/pdf' : 'application/octet-stream' }),
    );
    link(u);
    return () => URL.revokeObjectURL(u);
  }, [file, pdf]);
  const fields = Object.entries(file.parsed || readJD(file.text || ''));
  const names = {
    title: 'Position title',
    client: 'Project',
    skills: 'Skills',
    grade: 'Seniority',
    contract: 'Contract type',
    ...jdLabels,
  };
  return (
    <div className="jdFile">
      <FileText size={17} />
      <a download={file.name} href={url}>
        {file.name}
      </a>
      <button
        type="button"
        onClick={() => {
          source(!fields.length);
          set(true);
        }}
      >
        <Eye size={16} />
        {t('Xem trước', 'Preview')}
      </button>
      {open && (
        <Popup title={file.name} close={() => set(false)}>
          <div className="jdTabs">
            <button type="button" aria-pressed={!raw} onClick={() => source(false)}>
              {t('Thông tin nhận diện', 'Extracted fields')}
            </button>
            <button type="button" aria-pressed={raw} onClick={() => source(true)}>
              {pdf ? t('Tài liệu gốc', 'Original PDF') : t('Nội dung văn bản', 'Document text')}
            </button>
            <a download={file.name} href={url}>
              <Download size={16} />
              {t('Tải bản gốc', 'Download original')}
            </a>
          </div>
          {raw ? (
            pdf ? (
              <iframe title={file.name} src={url} />
            ) : (
              <pre>{file.text}</pre>
            )
          ) : fields.length ? (
            <table>
              <tbody>
                {fields.map(([k, v]) => (
                  <tr key={k}>
                    <th scope="row">{tr(names[k] || k)}</th>
                    <td>{v} {file.parsing?.sources[k]==='AI' && <small>· AI</small>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p>{t('Không nhận diện được trường nào.', 'No fields detected.')}</p>
          )}
        </Popup>
      )}
    </div>
  );
}
