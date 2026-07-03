import React from 'react';

const variants = {
    primary: {
        background: '#25D366',
        color: '#fff',
        border: 'none',
        hoverBg: '#1ebe5d',
    },
    secondary: {
        background: '#2a3942',
        color: '#e9edef',
        border: 'none',
        hoverBg: '#3b4a54',
    },
    danger: {
        background: '#ef4444',
        color: '#fff',
        border: 'none',
        hoverBg: '#dc2626',
    },
    ghost: {
        background: 'transparent',
        color: '#8696a0',
        border: '1px solid #3b4a54',
        hoverBg: '#2a3942',
    },
};

const sizes = {
    sm: { padding: '6px 14px', fontSize: 13 },
    md: { padding: '9px 20px', fontSize: 14 },
    lg: { padding: '12px 28px', fontSize: 15 },
};

const Button = ({
    children,
    variant = 'primary',
    size = 'md',
    fullWidth = false,
    disabled = false,
    loading = false,
    onClick,
    type = 'button',
    style = {},
}) => {
    const v = variants[variant] || variants.primary;
    const s = sizes[size] || sizes.md;
    const [hovered, setHovered] = React.useState(false);

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled || loading}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: s.padding,
                fontSize: s.fontSize,
                fontWeight: 600,
                borderRadius: 8,
                border: v.border,
                background: hovered && !disabled ? v.hoverBg : v.background,
                color: v.color,
                cursor: disabled || loading ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.5 : 1,
                width: fullWidth ? '100%' : 'auto',
                transition: 'background 0.15s ease',
                outline: 'none',
                fontFamily: 'inherit',
                letterSpacing: 0.2,
                ...style,
            }}
        >
            {loading && (
                <span style={{
                    width: 14,
                    height: 14,
                    border: '2px solid rgba(255,255,255,0.4)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'btn-spin 0.7s linear infinite',
                    display: 'inline-block',
                }} />
            )}
            {children}
            <style>{`@keyframes btn-spin { to { transform: rotate(360deg); } }`}</style>
        </button>
    );
};

export default Button;
