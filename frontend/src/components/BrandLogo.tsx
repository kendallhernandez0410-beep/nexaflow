import React from 'react';

interface BrandLogoProps {
  light?: boolean;
  showSlogan?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const HEIGHT_CLASS = {
  sm: 'h-7',
  md: 'h-9',
  lg: 'h-11',
};

const BrandLogo: React.FC<BrandLogoProps> = ({
  light = false,
  showSlogan = false,
  size = 'md',
}) => (
  <div className="flex flex-col items-start">
    <img
      src={light ? '/nexaflow-logo-light.png' : '/nexaflow-logo.png'}
      alt="NexaFlow Costa Rica"
      className={`${HEIGHT_CLASS[size]} w-auto object-contain select-none`}
    />
    {showSlogan && (
      <p className={`mt-1.5 text-xs ${light ? 'text-indigo-200' : 'text-slate-500'}`}>
        Conectamos talento, impulsamos futuro.
      </p>
    )}
  </div>
);

export default BrandLogo;
