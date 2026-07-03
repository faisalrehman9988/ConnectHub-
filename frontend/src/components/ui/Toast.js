import React, { useEffect, useState, useCallback } from 'react';

// ─── Single Toast Item ───────────────────────────────────────────────────────
const typeStyles = {
    success: { background: '#00a884', icon: '✓' },
    error:   { background: '#ef4444', icon: '✕' },
    info:    { background: '#2a3942', icon: 'ℹ' },
    warning: { background: '#f59e0b', icon: '⚠' },
};

const ToastItem = ({ id, message, type = 'info', duration = 3500, onRemove }) => {
    const [visible, setVisible] = useState(false);
    const t = typeStyles[type] || typeStyles.info;

    useEffect(() => {
        // Fade in
        requestAnimationFrame(() => setVisible(true));
        // Auto remove
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(() => onRemove(id), 300);
        }, duration);
        return () => clearTimeout(timer);
    }, [id, duration, onRemove]);

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 16px',
            background: t.background,
            borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            color: '#fff',
            fontSize: 14,
            fontWeight: 500,
            maxWidth: 320,
            opacity: visible ? 1 : 0,
            transform: visible ? 'translateY(0)' : 'translateY(12px)',
            transition: 'opacity 0.25s ease, transform 0.25s ease',
            cursor: 'pointer',
            userSelect: 'none',
        }}
            onClick={() => {
                setVisible(false);
                setTimeout(() => onRemove(id), 300);
            }}
        >
            <span style={{
                width: 20,
                height: 20,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 700,
                flexShrink: 0,
            }}>
                {t.icon}
            </span>
            {message}
        </div>
    );
};

// ─── Toast Container ─────────────────────────────────────────────────────────
let _addToast = null;

export const toast = {
    success: (msg, duration) => _addToast?.({ message: msg, type: 'success', duration }),
    error:   (msg, duration) => _addToast?.({ message: msg, type: 'error',   duration }),
    info:    (msg, duration) => _addToast?.({ message: msg, type: 'info',    duration }),
    warning: (msg, duration) => _addToast?.({ message: msg, type: 'warning', duration }),
};

const Toast = () => {
    const [toasts, setToasts] = useState([]);

    const addToast = useCallback((t) => {
        setToasts(prev => [...prev, { ...t, id: Date.now() + Math.random() }]);
    }, []);

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    useEffect(() => {
        _addToast = addToast;
        return () => { _addToast = null; };
    }, [addToast]);

    return (
        <div style={{
            position: 'fixed',
            bottom: 24,
            left: '50%',
            transform: 'translateX(-50%)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            zIndex: 9999,
            alignItems: 'center',
            pointerEvents: 'none',
        }}>
            {toasts.map(t => (
                <div key={t.id} style={{ pointerEvents: 'all' }}>
                    <ToastItem {...t} onRemove={removeToast} />
                </div>
            ))}
        </div>
    );
};

export default Toast;
