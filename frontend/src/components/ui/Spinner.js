import React from 'react';

const sizeMap = {
    sm: 18,
    md: 28,
    lg: 44,
};

const Spinner = ({
    size = 'md',
    color = '#25D366',
    fullScreen = false,
    label = '',
}) => {
    const px = sizeMap[size] || sizeMap.md;

    const spinner = (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
        }}>
            <div style={{
                width: px,
                height: px,
                border: `${px * 0.12}px solid rgba(255,255,255,0.1)`,
                borderTopColor: color,
                borderRadius: '50%',
                animation: 'spin 0.75s linear infinite',
            }} />
            {label && (
                <span style={{
                    fontSize: 13,
                    color: '#8696a0',
                    letterSpacing: 0.3,
                }}>
                    {label}
                </span>
            )}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (fullScreen) {
        return (
            <div style={{
                position: 'fixed',
                inset: 0,
                background: '#111b21',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 9999,
            }}>
                {spinner}
            </div>
        );
    }

    return spinner;
};

export default Spinner;
