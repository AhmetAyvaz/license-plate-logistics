import React from 'react';
import { Package, RefreshCw, Info, Trash2, MapPin, CheckCircle } from 'lucide-react';
import Button from './Button';

// Icon mapping for different button actions
const actionIconMap = {
    'create_loading_order': Package,
    'edit': RefreshCw,
    'view': Info,
    'delete': Trash2,
    'assign_depot': MapPin,
    'mark_loaded': CheckCircle,
};

// Color mapping for Bootstrap-style color classes
const colorClassMap = {
    'primary': 'bg-blue-500 hover:bg-blue-600',
    'success': 'bg-green-500 hover:bg-green-600',
    'danger': 'bg-red-500 hover:bg-red-600',
    'warning': 'bg-yellow-500 hover:bg-yellow-600',
    'info': 'bg-cyan-500 hover:bg-cyan-600',
    'secondary': 'bg-gray-500 hover:bg-gray-600',
};

/**
 * DynamicActionButtons component
 * Renders action buttons dynamically from column configuration in horizontal layout
 * Responsive: Scrolls horizontally on smaller screens
 * 
 * @param {Array} buttons - Array of button configs: [{label, action, color}, ...]
 * @param {Object} record - Current record being rendered
 * @param {Function} onAction - Callback when button is clicked
 */
export default function DynamicActionButtons({ buttons, record, onAction }) {
    // Handle case where buttons is a JSON string (from API)
    let parsedButtons = buttons;
    if (typeof buttons === 'string') {
        try {
            parsedButtons = JSON.parse(buttons);
        } catch (e) {
            console.warn('Failed to parse buttons:', buttons);
            return null;
        }
    }

    // Ensure it's an array
    if (!Array.isArray(parsedButtons)) {
        return null;
    }

    return (
        <div className="w-full">
            {/* Responsive horizontal scrollable container */}
            <div className="overflow-x-auto flex gap-1.5 pb-2 scrollbar-hide">
                <div className="flex gap-1.5 flex-nowrap min-w-min">
                    {parsedButtons.map((btn, index) => {
                        const Icon = actionIconMap[btn.action] || RefreshCw;
                        const colorClass = colorClassMap[btn.color] || colorClassMap['primary'];

                        return (
                            <Button
                                key={`${btn.action}-${index}`}
                                variant="custom"
                                size="sm"
                                icon={Icon}
                                onClick={() => onAction(btn.action, record)}
                                className={`${colorClass} text-white px-2.5 py-1.5 rounded transition-all shadow-sm flex-shrink-0 text-xs font-medium whitespace-nowrap`}
                                title={btn.label}
                            >
                                {btn.label}
                            </Button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
