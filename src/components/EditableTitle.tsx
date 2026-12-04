import React, { useState, useEffect } from 'react';
import { Edit3, Check, X } from 'lucide-react';

interface EditableTitleProps {
  value: string;
  onSave: (nextValue: string) => void;
  isEditable: boolean;
  as?: 'span' | 'h1' | 'h2' | 'h3' | 'p';
  className?: string;
  inputClassName?: string;
  buttonClassName?: string;
  editLabel?: string;
  multiline?: boolean;
  iconOnly?: boolean;
  renderDisplay?: (val: string) => React.ReactNode;
}

export const EditableTitle: React.FC<EditableTitleProps> = ({
  value,
  onSave,
  isEditable,
  as = 'span',
  className = '',
  inputClassName = '',
  buttonClassName = '',
  editLabel = 'Sửa tiêu đề',
  multiline = false,
  iconOnly = false,
  renderDisplay,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const handleCommit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = draft.trim();
    if (cleaned) {
      onSave(cleaned);
    } else {
      setDraft(value);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setDraft(value);
    setIsEditing(false);
  };

  if (isEditable && isEditing) {
    return (
      <form
        onSubmit={handleCommit}
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-1 max-w-full flex-wrap z-20 relative"
      >
        {multiline ? (
          <textarea
            rows={2}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                handleCancel();
              } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleCommit();
              }
            }}
            aria-label={editLabel}
            autoFocus
            className={`px-2.5 py-1.5 rounded-xl bg-[#FFFDF9] text-[#5C3A2E] text-xs sm:text-sm font-body font-bold outline-none ring-2 ring-[#7EC4EE] min-w-[200px] sm:min-w-[260px] max-w-full resize-y ${inputClassName}`}
          />
        ) : (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation();
                handleCancel();
              }
            }}
            aria-label={editLabel}
            autoFocus
            className={`px-2.5 py-1 rounded-xl bg-[#FFFDF9] text-[#5C3A2E] text-xs sm:text-sm font-body font-bold outline-none ring-2 ring-[#7EC4EE] min-w-[140px] max-w-full ${inputClassName}`}
          />
        )}
        <button
          type="submit"
          aria-label={`Lưu ${editLabel}`}
          title="Lưu nội dung"
          className="p-1.5 rounded-xl bg-[#A8E6CF] hover:bg-[#8CE0C3] text-[#5C3A2E] cursor-pointer lineless-btn shrink-0"
        >
          <Check className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleCancel}
          aria-label={`Hủy ${editLabel}`}
          title="Hủy"
          className="p-1.5 rounded-xl bg-[#DDF1FA] hover:bg-[#BCE3F7] text-[#5C3A2E] cursor-pointer lineless-btn shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </form>
    );
  }

  if (iconOnly) {
    if (!isEditable) return null;
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setIsEditing(true);
        }}
        aria-label={editLabel}
        title={editLabel}
        className={`inline-flex items-center justify-center p-1 rounded-lg bg-[#DDF1FA] hover:bg-[#FFE885] text-[#5C3A2E] cursor-pointer transition-colors shrink-0 shadow-[0_2px_6px_rgba(92,58,46,0.12)] ${buttonClassName}`}
      >
        <Edit3 className="w-3 h-3" />
      </button>
    );
  }

  const Tag = as;

  return (
    <span className="inline-flex items-center gap-1.5 max-w-full align-middle">
      <Tag className={className}>{renderDisplay ? renderDisplay(value) : value}</Tag>
      {isEditable && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setDraft(value);
            setIsEditing(true);
          }}
          aria-label={editLabel}
          title={editLabel}
          className={`inline-flex items-center justify-center p-1 rounded-lg bg-[#DDF1FA] hover:bg-[#FFE885] text-[#5C3A2E] cursor-pointer transition-colors shrink-0 shadow-[0_2px_6px_rgba(92,58,46,0.12)] ${buttonClassName}`}
        >
          <Edit3 className="w-3 h-3" />
        </button>
      )}
    </span>
  );
};
