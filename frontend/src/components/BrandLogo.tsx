import React from 'react';
import { useTheme } from '../context/ThemeContext';

interface BrandLogoProps {
  light?: boolean;
  showSlogan?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const HEIGHT_CLASS = {
  sm: 'h-8',
  md: 'h-11',
  lg: 'h-14',
  xl: 'h-16',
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
        className={`${HEIGHT_CLASS[size]} w-auto object-contain select-none drop-shadow-xs transition-transform duration-200 hover:scale-[1.02]`}
      />
      {showSlogan && (
        <p className={`mt-1.5 text-[11px] font-medium ${useLightAsset ? 'text-indigo-200' : 'text-slate-500'}`}>
          Conectamos talento, impulsamos futuro.
        </p>
      )}
    </div>
  );
};

export default BrandLogo;
