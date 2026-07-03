import React from 'react';
import Modal from './Modal';
import Button from './Button';

const ConfirmModal = ({
    isOpen,
    onClose,
    onConfirm,
    title = 'Are you sure?',
    message = '',
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'danger',
}) => {
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} width={380}>
            {message && (
                <p style={{
                    margin: '0 0 24px',
                    fontSize: 14,
                    color: '#8696a0',
                    lineHeight: 1.6,
                }}>
                    {message}
                </p>
            )}
            <div style={{
                display: 'flex',
                gap: 10,
                justifyContent: 'flex-end',
            }}>
                <Button variant="ghost" size="sm" onClick={onClose}>
                    {cancelText}
                </Button>
                <Button variant={variant} size="sm" onClick={() => { onConfirm(); onClose(); }}>
                    {confirmText}
                </Button>
            </div>
        </Modal>
    );
};

export default ConfirmModal;