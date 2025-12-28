import React, { useState, useRef, useEffect } from 'react';
import { HelpCircle } from 'lucide-react';
import { createPortal } from 'react-dom';

interface TooltipProps {
    content: string;
    children?: React.ReactNode;
}

export function Tooltip({ content, children }: TooltipProps) {
    const [isVisible, setIsVisible] = useState(false);
    const triggerRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const tooltipRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isVisible && triggerRef.current) {
            const updatePosition = () => {
                const rect = triggerRef.current?.getBoundingClientRect();
                if (!rect) return;

                // Default: Centers above the trigger
                // We want to position the tooltip ABOVE the element with some spacing
                let top = rect.top - 10;
                let left = rect.left + rect.width / 2;

                // Get viewport dimensions
                const viewportWidth = window.innerWidth;
                const tooltipWidth = 256; // w-64 = 16rem = 256px

                // Adjust horizontal position if it overflows right
                if (left + tooltipWidth / 2 > viewportWidth - 20) {
                    left = viewportWidth - tooltipWidth / 2 - 20;
                }

                // Adjust horizontal position if it overflows left
                if (left - tooltipWidth / 2 < 20) {
                    left = tooltipWidth / 2 + 20;
                }

                // If triggers is too high (near top edge), show BELOW instead
                if (top < 100) {
                    top = rect.bottom + 10;
                }

                setPosition({ top, left });
            };

            updatePosition();

            window.addEventListener('scroll', updatePosition);
            window.addEventListener('resize', updatePosition);

            return () => {
                window.removeEventListener('scroll', updatePosition);
                window.removeEventListener('resize', updatePosition);
            };
        }
    }, [isVisible]);

    // Calculate Y translation based on whether we are showing above or below
    // If top > trigger bottom, we are showing BELOW, so we translate 0 (top is top edge of tooltip)
    // If top < trigger top, we are showing ABOVE, so we translate -100% (top is bottom edge of tooltip)
    const triggerBottom = triggerRef.current?.getBoundingClientRect().bottom || 0;
    const translateY = position.top > triggerBottom ? '0' : '-100%';

    return (
        <>
            <div
                ref={triggerRef}
                className="relative inline-flex items-center"
                onMouseEnter={() => setIsVisible(true)}
                onMouseLeave={() => setIsVisible(false)}
            >
                <div className="cursor-help text-gray-400 hover:text-blue-500 transition-colors">
                    {children || <HelpCircle size={14} />}
                </div>
            </div>

            {isVisible && createPortal(
                <div
                    ref={tooltipRef}
                    style={{
                        top: position.top,
                        left: position.left,
                        transform: `translate(-50%, ${translateY})`
                    }}
                    className="fixed z-[9999] w-64 p-3 bg-gray-900 text-white text-xs rounded-lg shadow-xl animate-in fade-in zoom-in-95 duration-200 pointer-events-none"
                >
                    <div className="relative">
                        {content}
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
