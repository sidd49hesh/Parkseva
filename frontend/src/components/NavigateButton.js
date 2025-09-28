import React from 'react';
import { openInGoogleMaps } from '../utils/googleMaps';

const NavigateButton = ({
  latitude,
  longitude,
  label = 'Parking Spot',
  style = {},
  className = '',
  size = 'medium',
  variant = 'primary'
}) => {
  const handleNavigate = () => {
    if (!latitude || !longitude) {
      alert('Location coordinates not available');
      return;
    }
    openInGoogleMaps(latitude, longitude, label);
  };

  const baseStyle = {
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    transition: 'all 0.2s ease',
    ...style
  };

  const sizeStyles = {
    small: {
      padding: '6px 12px',
      fontSize: '12px'
    },
    medium: {
      padding: '8px 16px',
      fontSize: '14px'
    },
    large: {
      padding: '12px 20px',
      fontSize: '16px'
    }
  };

  const variantStyles = {
    primary: {
      background: '#16a34a',
      color: 'white'
    },
    secondary: {
      background: '#6b7280',
      color: 'white'
    },
    outline: {
      background: 'transparent',
      color: '#16a34a',
      border: '1px solid #16a34a'
    }
  };

  const finalStyle = {
    ...baseStyle,
    ...sizeStyles[size],
    ...variantStyles[variant]
  };

  return (
    <button
      onClick={handleNavigate}
      style={finalStyle}
      className={className}
      title={`Navigate to ${label}`}
    >
      <span>🧭</span>
      Navigate
    </button>
  );
};

export default NavigateButton;