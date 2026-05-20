type IconProps = {
  className?: string;
};

function iconClassName(className?: string): string {
  return `ui-icon ${className ?? ""}`.trim();
}

export function BackIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M9.5 3.5 5 8l4.5 4.5" />
      <path d="M5.5 8h7" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="m3.2 8.4 2.8 2.8 6.8-6.8" />
    </svg>
  );
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="m4 6.5 4 4 4-4" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="m4.5 4.5 7 7" />
      <path d="m11.5 4.5-7 7" />
    </svg>
  );
}

export function ImageIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <rect x="2.8" y="3.2" width="10.4" height="9.6" rx="1.4" />
      <path d="m4.4 11 2.7-3 2.1 2.1 1.1-1.2 1.9 2.1" />
      <path d="M10.6 5.8h.1" />
    </svg>
  );
}

export function LockIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <rect x="3.8" y="7" width="8.4" height="6" rx="1" />
      <path d="M5.6 7V5.5a2.4 2.4 0 0 1 4.8 0V7" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M8 3.5v9" />
      <path d="M3.5 8h9" />
    </svg>
  );
}

export function UnlockIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <rect x="3.8" y="7" width="8.4" height="6" rx="1" />
      <path d="M5.6 7V5.5a2.4 2.4 0 0 1 4.2-1.6" />
    </svg>
  );
}

export function EditIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3 11.7 3.6 9l6.9-6.9 2.4 2.4L6 11.4l-3 .3Z" />
      <path d="M2.5 13.2h10.8" />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg className={iconClassName(className)} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
      <path d="M3.2 4.5h9.6" />
      <path d="M6.3 4.5V3.2h3.4v1.3" />
      <path d="M4.5 6.1 5 13h6l.5-6.9" />
      <path d="M6.8 7.6v3.6" />
      <path d="M9.2 7.6v3.6" />
    </svg>
  );
}
