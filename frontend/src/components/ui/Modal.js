import React, { useEffect } from 'react';

const Modal = ({
    isOpen,
    onClose,
    title = '',
    children,
    width = 420,
    hideClose = false,
}) => {
    // Close on Escape key
    useEffect(() => {
        if (!isOpen) return;
        const handler = (e) => { if (e.key === 'Escape') onClose(); };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.6)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: 16,
            }}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: '#202c33',
                    borderRadius: 12,
                    width: '100%',
                    maxWidth: width,
                    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                    overflow: 'hidden',
                    animation: 'modal-in 0.18s ease',
                }}
            >
                {/* Header */}
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '18px 20px 14px',
                    borderBottom: '1px solid #2a3942',
                }}>
                    <h3 style={{
                        margin: 0,
                        fontSize: 16,
                        fontWeight: 600,
                        color: '#e9edef',
                    }}>
                        {title}
                    </h3>
                    {!hideClose && (
                        <button
                            onClick={onClose}
                            style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#8696a0',
                                fontSize: 20,
                                lineHeight: 1,
                                padding: 4,
                                borderRadius: 4,
                                display: 'flex',
                                alignItems: 'center',
                            }}
                        >
                            ✕
                        </button>
                    )}
                </div>

                {/* Body */}
                <div style={{ padding: '20px' }}>
                    {children}
                </div>

                <style>{`
                    @keyframes modal-in {
                        from { opacity: 0; transform: scale(0.95) translateY(8px); }
                        to   { opacity: 1; transform: scale(1) translateY(0); }
                    }
                `}</style>
            </div>
        </div>
    );
};

export default Modal;
