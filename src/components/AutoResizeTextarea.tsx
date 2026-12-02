import React, { useEffect, useRef, useLayoutEffect } from 'react';

interface AutoResizeTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
}

export const AutoResizeTextarea: React.FC<AutoResizeTextareaProps> = ({
  value,
  onChange,
  minRows = 1,
  className = '',
  style,
  ...props
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const resize = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    // Reset height to calculate true scrollHeight without previous expansion
    textarea.style.height = 'auto';

    // Calculate minimum height based on minRows (approx 20px per line + padding)
    const computedStyle = window.getComputedStyle(textarea);
    const lineHeight = parseFloat(computedStyle.lineHeight) || 18;
    const paddingTop = parseFloat(computedStyle.paddingTop) || 8;
    const paddingBottom = parseFloat(computedStyle.paddingBottom) || 8;
    const borderTop = parseFloat(computedStyle.borderTopWidth) || 1;
    const borderBottom = parseFloat(computedStyle.borderBottomWidth) || 1;

    const minHeight = minRows * lineHeight + paddingTop + paddingBottom + borderTop + borderBottom;
    const newHeight = Math.max(textarea.scrollHeight, minHeight);

    textarea.style.height = `${newHeight}px`;
  };

  useLayoutEffect(() => {
    resize();
  }, [value]);

  useEffect(() => {
    // Also resize on window resize to accommodate container width changes
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange?.(e);
    resize();
  };

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={handleChange}
      className={`resize-none overflow-hidden transition-[height] duration-75 ${className}`}
      style={{
        resize: 'none', // Strict manual resize prevention
        ...style,
      }}
      {...props}
    />
  );
};
