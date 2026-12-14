import React from 'react';
import { useTheme } from '../context/ThemeContext';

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
}) => {
  const { isDark } = useTheme();
  const useLightAsset = light || isDark;

  return (
    <div className="flex flex-col items-start">
      <img
        src={useLightAsset ? '/nexaflow-logo-light.png' : '/nexaflow-logo.png'}
        alt="NexaFlow Costa Rica"
        className={`${HEIGHT_CLASS[size]} w-auto object-contain select-none`}
      />
      {showSlogan && (
        <p className={`mt-1 text-[11px] ${useLightAsset ? 'text-indigo-200/80' : 'text-slate-500'}`}>
          Conectamos talento, impulsamos futuro.
        </p>
      )}
    </div>
  );
};

export default BrandLogo;
