import React, { useState, useEffect } from 'react';
import { cn } from '../lib/utils';

interface TimeInputProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
}

export function TimeInput({ value, onChange, className, placeholder = '00:00:00', disabled }: TimeInputProps) {
    const [displayVal, setDisplayVal] = useState(value);

    // Sync with parent value
    useEffect(() => {
        setDisplayVal(value || '');
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Remove non-numeric characters
        let val = e.target.value.replace(/[^0-9]/g, '');

        // Limit to 6 digits (HHMMSS)
        if (val.length > 6) val = val.slice(0, 6);

        // Format as HH:MM:SS
        let formatted = '';
        if (val.length > 0) formatted += val.slice(0, 2);
        if (val.length > 2) formatted += ':' + val.slice(2, 4);
        if (val.length > 4) formatted += ':' + val.slice(4, 6);

        setDisplayVal(formatted);

        // Propagate change if it looks like a valid time part or empty
        // We propagate "formatted" so parent gets the colon version
        onChange(formatted);
    };

    const handleBlur = () => {
        // Optional: Validate time logic on blur (e.g. MM < 60)
        // For now, we trust the visual mask
    };

    return (
        <input
            type="text"
            className={cn("text-center font-mono placeholder-gray-300", className)}
            placeholder={placeholder}
            value={displayVal}
            onChange={handleChange}
            onBlur={handleBlur}
            maxLength={8} // 00:00:00
            disabled={disabled}
        />
    );
}
