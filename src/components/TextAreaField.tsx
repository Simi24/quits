import type { TextareaHTMLAttributes } from "react";

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

/** A few lines of free text; the label is always visible. */
export const TextAreaField = ({ label, id, ...rest }: TextAreaFieldProps) => (
  <label className="grid min-w-0 gap-1.5" htmlFor={id}>
    <span className="text-sm font-semibold">{label}</span>
    <textarea
      id={id}
      rows={2}
      className="field-sizing-content min-h-12 w-full resize-none rounded-[14px] border-[1.5px] border-line bg-receipt px-3.5 py-2.5 text-ink placeholder:text-ink-2 focus:border-ink focus:outline-none"
      {...rest}
    />
  </label>
);
