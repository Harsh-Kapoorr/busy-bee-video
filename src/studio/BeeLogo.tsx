import React from 'react';

/**
 * Sculpted Apple-grade Busy Bee icon — obsidian squircle with top specular rim,
 * frosted translucent wings, warm golden honey abdomen, crisp ink stripes, and delicate antennae.
 */
export const BeeLogo: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 44 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bb-squircle" x1="22" y1="2" x2="22" y2="42" gradientUnits="userSpaceOnUse">
        <stop stopColor="#23252C" />
        <stop offset="1" stopColor="#0E1015" />
      </linearGradient>
      <linearGradient id="bb-honey" x1="22" y1="15" x2="22" y2="35" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FDE047" />
        <stop offset="0.52" stopColor="#FACC15" />
        <stop offset="1" stopColor="#D97706" />
      </linearGradient>
      <linearGradient id="bb-wing" x1="22" y1="9" x2="22" y2="23" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" stopOpacity="0.96" />
        <stop offset="1" stopColor="#DBEAFE" stopOpacity="0.72" />
      </linearGradient>
    </defs>

    {/* Apple-style squircle base with subtle inner specular highlight */}
    <rect x="2" y="2" width="40" height="40" rx="11" fill="url(#bb-squircle)" />
    <rect
      x="2.5"
      y="2.5"
      width="39"
      height="39"
      rx="10.5"
      stroke="white"
      strokeOpacity="0.14"
      strokeWidth="1"
    />

    {/* Delicate curved antennae */}
    <path
      d="M19.5 14.5C18.6 11.8 16.9 10.6 15.2 10.4"
      stroke="#FDE047"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <path
      d="M24.5 14.5C25.4 11.8 27.1 10.6 28.8 10.4"
      stroke="#FDE047"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="15" cy="10.4" r="1.2" fill="#FDE047" />
    <circle cx="29" cy="10.4" r="1.2" fill="#FDE047" />

    {/* Symmetrical sculpted translucent wings */}
    <path
      d="M21 20.5C15.8 16.4 9.6 15.4 8.7 19.3C7.9 22.8 13.4 25.4 19.8 24.4L21 20.5Z"
      fill="url(#bb-wing)"
    />
    <path
      d="M23 20.5C28.2 16.4 34.4 15.4 35.3 19.3C36.1 22.8 30.6 25.4 24.2 24.4L23 20.5Z"
      fill="url(#bb-wing)"
    />

    {/* Bee head */}
    <circle cx="22" cy="16.2" r="3.4" fill="#FACC15" />

    {/* Golden honey abdomen */}
    <ellipse cx="22" cy="26.2" rx="6.2" ry="8.1" fill="url(#bb-honey)" />

    {/* Precision curved ink stripes */}
    <path
      d="M16.1 23.7C18 24.5 26 24.5 27.9 23.7"
      stroke="#111318"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M16.4 28.2C18.3 29 25.7 29 27.6 28.2"
      stroke="#111318"
      strokeWidth="2.4"
      strokeLinecap="round"
    />

    {/* Subtle stinger tip */}
    <path d="M20.6 33.8L22 36.4L23.4 33.8H20.6Z" fill="#F59E0B" />
  </svg>
);
