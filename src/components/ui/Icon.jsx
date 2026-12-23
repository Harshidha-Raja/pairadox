import React from 'react';

/**
 * Shared <Icon> wrapper for lucide-react icons.
 * Enforces the project convention: 20px, strokeWidth 2, currentColor.
 * Usage: <Icon as={Heart} className="shrink-0" />
 */
export function Icon({
  as: LucideIcon,
  size = 20,
  strokeWidth = 2,
  color = 'currentColor',
  className = '',
  ...props
}) {
  if (!LucideIcon) return null;
  return (
    <LucideIcon
      size={size}
      strokeWidth={strokeWidth}
      color={color}
      className={className}
      aria-hidden={props['aria-label'] ? undefined : true}
      {...props}
    />
  );
}

export default Icon;
