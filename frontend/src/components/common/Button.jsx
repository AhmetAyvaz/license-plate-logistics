import React from 'react';

// Variant styles configuration
const VARIANTS = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-md shadow-blue-500/20 active:bg-blue-800",
    secondary: "bg-gray-500 text-white hover:bg-gray-600 shadow-md shadow-gray-500/20 active:bg-gray-700",
    danger: "bg-red-500 text-white hover:bg-red-600 shadow-md shadow-red-500/20 active:bg-red-700",
    warning: "bg-orange-500 text-white hover:bg-orange-600 shadow-md shadow-orange-500/20 active:bg-orange-700",
    success: "bg-green-600 text-white hover:bg-green-700 shadow-md shadow-green-500/20 active:bg-green-800",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900",
    outline: "bg-transparent border border-gray-300 text-gray-700 hover:bg-gray-50",
    info: "bg-sky-500 text-white hover:bg-sky-600 shadow-md shadow-sky-500/20 active:bg-sky-700",
    purple: "bg-purple-600 text-white hover:bg-purple-700 shadow-md shadow-purple-500/20 active:bg-purple-800",
};

const SIZES = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
    lg: "px-6 py-2 text-base",
};

/**
 * Reusable Button Component
 * 
 * @param {string} variant - primary, secondary, danger, warning, success, ghost, outline, info
 * @param {string} size - sm, md, lg
 * @param {React.ElementType} icon - Lucide icon component
 * @param {boolean} isLoading - Show loading spinner
 * @param {string} className - Additional classes
 * @param {React.ReactNode} children - Button content
 */
export default function Button({
    variant = 'primary',
    size = 'md',
    icon: Icon,
    isLoading = false,
    className = '',
    children,
    disabled,
    ...rest
}) {
    const baseClasses = "inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed";
    
    // Fallback if variant doesn't exist
    const variantClasses = VARIANTS[variant] || VARIANTS.primary;
    const sizeClasses = SIZES[size] || SIZES.md;

    return (
        <button
            className={`${baseClasses} ${variantClasses} ${sizeClasses} ${className}`}
            disabled={disabled || isLoading}
            {...rest}
        >
            {isLoading ? (
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            ) : Icon ? (
                <Icon size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} className={children ? "mr-1.5" : ""} />
            ) : null}
            {children}
        </button>
    );
}
