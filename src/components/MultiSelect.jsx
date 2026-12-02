import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check, X, Search } from 'lucide-react';

const parseSelected = (value) => {
  if (Array.isArray(value)) {
    return value.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
};

const MultiSelect = ({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select options',
  emptyText = 'No options available',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef(null);

  const selectedList = parseSelected(value);
  const normalizedOptions = Array.from(
    new Set([...options.map((o) => String(o).trim()).filter(Boolean), ...selectedList])
  );

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const emitChange = (nextList) => {
    if (onChange) {
      onChange(nextList.join(', '), nextList);
    }
  };

  const toggleOption = (opt) => {
    if (disabled) return;
    const exists = selectedList.includes(opt);
    const next = exists
      ? selectedList.filter((item) => item !== opt)
      : [...selectedList, opt];
    emitChange(next);
  };

  const removeTag = (e, opt) => {
    e.stopPropagation();
    if (disabled) return;
    emitChange(selectedList.filter((item) => item !== opt));
  };

  const filteredOptions = normalizedOptions.filter((opt) =>
    opt.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            setIsOpen((prev) => !prev);
          }
        }}
        className={`min-h-[42px] w-full border rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 bg-white transition-all ${
          disabled
            ? 'bg-gray-100 border-gray-200 cursor-not-allowed'
            : isOpen
            ? 'border-primary ring-1 ring-primary cursor-pointer'
            : 'border-gray-200 hover:border-gray-300 cursor-pointer'
        }`}
      >
        <div className="flex flex-wrap gap-1.5 flex-1 min-w-0 py-0.5">
          {selectedList.length === 0 ? (
            <span className="text-[13px] text-gray-400 px-1">{placeholder}</span>
          ) : (
            selectedList.map((item) => (
              <span
                key={item}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-primary border border-emerald-200 text-[12px] font-semibold"
              >
                {item}
                {!disabled && (
                  <button
                    type="button"
                    onClick={(e) => removeTag(e, item)}
                    className="hover:text-red-500 focus:outline-none"
                    title={`Remove ${item}`}
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))
          )}
        </div>
        <ChevronDown
          size={16}
          className={`text-gray-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
          {normalizedOptions.length > 5 && (
            <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-gray-50/70">
              <Search size={14} className="text-gray-400 ml-1 shrink-0" />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-full text-[12.5px] bg-transparent text-gray-700 focus:outline-none"
              />
            </div>
          )}

          {options.length > 0 && (
            <div className="px-3 py-1.5 border-b border-gray-100 flex items-center justify-between text-[11px] bg-gray-50/40">
              <span className="font-semibold text-gray-500">
                {selectedList.length} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => emitChange(normalizedOptions)}
                  className="font-semibold text-primary hover:underline"
                >
                  Select All
                </button>
                {selectedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => emitChange([])}
                    className="font-semibold text-red-500 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="max-h-52 overflow-y-auto p-1.5 custom-scrollbar">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-[12px] text-gray-400 italic">
                {options.length === 0 ? emptyText : 'No matching options found'}
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedList.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleOption(opt)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-[13px] flex items-center justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-emerald-50 text-primary font-semibold'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="truncate">{opt}</span>
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-primary border-primary text-white'
                          : 'border-gray-300 bg-white'
                      }`}
                    >
                      {isSelected && <Check size={11} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MultiSelect;
