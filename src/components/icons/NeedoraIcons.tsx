import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export function IconStorefront({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 9.5V19C4 19.8284 4.67157 20.5 5.5 20.5H18.5C19.3284 20.5 20 19.8284 20 19V9.5" fill="#0B7268" fillOpacity="0.12" />
      <path d="M3.5 9.5L5.1 4.5C5.29 3.9 5.85 3.5 6.48 3.5H17.52C18.15 3.5 18.71 3.9 18.9 4.5L20.5 9.5" stroke="#0C2422" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 9.5C3.5 10.88 4.62 12 6 12C7.38 12 8.5 10.88 8.5 9.5C8.5 10.88 9.62 12 11 12C12.38 12 13.5 10.88 13.5 9.5C13.5 10.88 14.62 12 16 12C17.38 12 18.5 10.88 18.5 9.5C18.5 10.88 19.62 12 20.5 12" stroke="#0B7268" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M5 12V19.5C5 20.05 5.45 20.5 6 20.5H18C18.55 20.5 19 20.05 19 19.5V12" stroke="#0C2422" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M9.5 20.5V15.5C9.5 14.95 9.95 14.5 10.5 14.5H13.5C14.05 14.5 14.5 14.95 14.5 15.5V20.5" stroke="#0C2422" strokeWidth="1.65" />
      <circle cx="17.5" cy="6.2" r="1.1" fill="#1FB592" />
    </svg>
  );
}

export function IconInventory({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" fill="#0B7268" fillOpacity="0.12" />
      <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" stroke="#0C2422" strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M4 7.5L12 12L20 7.5" stroke="#0B7268" strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M12 12V21" stroke="#0C2422" strokeWidth="1.65" strokeLinecap="round" />
      <path d="M8 5.25L16 9.75" stroke="#1FB592" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
  );
}

export function IconServicePro({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#1FB592" fillOpacity="0.12" />
      <path d="M14.7 6.3A4.5 4.5 0 0 0 8.55 11.4L4.7 15.25C4.1 15.85 4.1 16.82 4.7 17.42L6.58 19.3C7.18 19.9 8.15 19.9 8.75 19.3L12.6 15.45A4.5 4.5 0 0 0 17.7 9.3L15.1 11.9L12.1 8.9L14.7 6.3Z" stroke="#0C2422" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="17.5" cy="6.5" r="2" fill="#0B7268" />
    </svg>
  );
}

export function IconReelsCinema({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="3" width="12" height="18" rx="3" fill="#0B7268" fillOpacity="0.14" stroke="#0C2422" strokeWidth="1.65" />
      <path d="M10.5 9.25L15 12L10.5 14.75V9.25Z" fill="#0B7268" stroke="#0C2422" strokeWidth="1.35" strokeLinejoin="round" />
      <line x1="9.5" y1="18" x2="14.5" y2="18" stroke="#1FB592" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
  );
}

export function IconDoraCore({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="#0B7268" fillOpacity="0.15" />
      <path d="M12 3.5L14.2 9.8L20.5 12L14.2 14.2L12 20.5L9.8 14.2L3.5 12L9.8 9.8L12 3.5Z" stroke="#0B7268" strokeWidth="1.65" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.2" fill="#1FB592" />
    </svg>
  );
}

export function IconVerifiedShield({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L19 6V11.5C19 16.05 16.02 20.1 12 21.5C7.98 20.1 5 16.05 5 11.5V6L12 3Z" fill="#1FB592" fillOpacity="0.15" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
      <path d="M9 12.2L11 14.2L15.5 9.7" stroke="#1FB592" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconZeroCommission({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#0B7268" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.65" />
      <path d="M9 8.5H15M9 11.5H14.2C14.2 13.4 12.7 14.5 10.5 14.5L14.5 18" stroke="#0B7268" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconGeospatial({ className = '', size = 24 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="11" r="7.5" fill="#0B7268" fillOpacity="0.12" />
      <path d="M12 21C15.5 17.5 18 14.3 18 10.5C18 7.19 15.31 4.5 12 4.5C8.69 4.5 6 7.19 6 10.5C6 14.3 8.5 17.5 12 21Z" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" />
      <circle cx="12" cy="10.5" r="2.2" fill="#1FB592" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
