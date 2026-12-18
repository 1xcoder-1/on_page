import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      focusable="false"
      height="18"
      viewBox="0 0 18 18"
      width="18"
      {...props}
    >
      {children}
    </svg>
  );
}

export function CheckGlyph(props: IconProps) {
  return (
    <Base strokeLinecap="round" strokeLinejoin="round" {...props}>
      <polyline
        points="2.75 9.25 6.75 14.25 15.25 3.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </Base>
  );
}

export function CopyGlyph(props: IconProps) {
  return (
    <Base strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect
        height="9"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
        width="7"
        x="6.25"
        y="6.25"
      />
      <path
        d="M11.75 6.25V4.75C11.75 3.922 11.078 3.25 10.25 3.25H4.75C3.922 3.25 3.25 3.922 3.25 4.75V10.25C3.25 11.078 3.922 11.75 4.75 11.75H6.25"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </Base>
  );
}

export function InfoGlyph(props: IconProps) {
  return (
    <Base
      className="shrink-0"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path
        d="M9 16.25C13.004 16.25 16.25 13.004 16.25 9C16.25 4.996 13.004 1.75 9 1.75C4.996 1.75 1.75 4.996 1.75 9C1.75 13.004 4.996 16.25 9 16.25Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M9 12.75V9.25C9 8.9739 8.7761 8.75 8.5 8.75H7.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M9 6.75C8.448 6.75 8 6.301 8 5.75C8 5.199 8.448 4.75 9 4.75C9.552 4.75 10 5.199 10 5.75C10 6.301 9.552 6.75 9 6.75Z"
        fill="currentColor"
        stroke="none"
      />
    </Base>
  );
}

export function MoonGlyph(props: IconProps) {
  return (
    <Base
      className="shrink-0"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path
        d="M13,11.75c-3.452,0-6.25-2.798-6.25-6.25,0-1.352,.433-2.599,1.162-3.622-3.364,.628-5.912,3.575-5.912,7.122,0,4.004,3.246,7.25,7.25,7.25,3.372,0,6.198-2.306,7.009-5.424-.95,.583-2.063,.924-3.259,.924Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </Base>
  );
}

export function SunGlyph(props: IconProps) {
  return (
    <Base
      className="shrink-0"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <circle cx="9" cy="9" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M9 1.75V3M9 15V16.25M16.25 9H15M3 9H1.75M14.126 3.874L13.25 4.75M4.75 13.25L3.874 14.126M14.126 14.126L13.25 13.25M4.75 4.75L3.874 3.874"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </Base>
  );
}

export function GithubGlyph(props: IconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="currentColor"
      focusable="false"
      height="18"
      viewBox="0 0 32 32"
      width="18"
      {...props}
    >
      <path d="M16,2.345c7.735,0,14,6.265,14,14-.002,6.015-3.839,11.359-9.537,13.282-.7,.14-.963-.298-.963-.665,0-.473,.018-1.978,.018-3.85,0-1.312-.437-2.152-.945-2.59,3.115-.35,6.388-1.54,6.388-6.912,0-1.54-.543-2.783-1.435-3.762,.14-.35,.63-1.785-.14-3.71,0,0-1.173-.385-3.85,1.435-1.12-.315-2.31-.472-3.5-.472s-2.38,.157-3.5,.472c-2.677-1.802-3.85-1.435-3.85-1.435-.77,1.925-.28,3.36-.14,3.71-.892,.98-1.435,2.24-1.435,3.762,0,5.355,3.255,6.563,6.37,6.913-.403,.35-.77,.963-.893,1.872-.805,.368-2.818,.963-4.077-1.155-.263-.42-1.05-1.452-2.152-1.435-1.173,.018-.472,.665,.017,.927,.595,.332,1.277,1.575,1.435,1.978,.28,.787,1.19,2.293,4.707,1.645,0,1.173,.018,2.275,.018,2.607,0,.368-.263,.787-.963,.665-5.719-1.904-9.576-7.255-9.573-13.283,0-7.735,6.265-14,14-14Z" />
    </svg>
  );
}
