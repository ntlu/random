import React from 'react';
import { Button as MuiButton, ButtonProps } from '@mui/material';

export const Button = (props: ButtonProps) => {
    return <MuiButton {...props} />;
};

export const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => {
    return (
        <div className={`bg-white rounded-lg shadow-md overflow-hidden ${className}`}>
            {children}
        </div>
    );
};
