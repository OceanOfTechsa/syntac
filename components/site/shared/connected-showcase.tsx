"use client";

import { useRef, useEffect, useId, useState } from "react";

import { cn } from "@/lib/utils";
import { gsap } from "@/lib/gsap";

interface ConnectedShowcaseProps {
    figmaImageLight: string;
    figmaImageDark?: string;
    codeImage: string;
    figmaAlt?: string;
    codeAlt?: string;
    figmaAspect?: string; // tailwind aspect-* class, e.g. "aspect-9/11"
    codeAspect?: string; // e.g. "aspect-229/220"
    gap?: string; // tailwind gap-* class, e.g. "gap-25"
    glowWidth?: number; // % of the connector the glow covers. Smaller = shorter glow
    duration?: number; // seconds for one full pass. Higher = slower
    className?: string;
}

function BrandIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 149 112" width="24" height="24">
            <title>SYNTAC icon (transparent)</title>
            <ellipse fillOpacity=".22" cx="109" cy="95.5" rx="19" ry="4.2" fill="#0B9944"/>
            <path d="M13,13 L60,50 L13,87" fill="none" stroke="#0B9944" strokeWidth="26" strokeLinecap="round" strokeLinejoin="round"/>
            <rect x="-25" y="-11" width="50" height="22" rx="11" fill="#FFC400" transform="translate(109,71) rotate(-14)"/>
            <g fill="none" stroke="#FFC400" strokeWidth="4.5" strokeLinecap="round">
                <path d="M89,49 L83,42"/><path d="M108,44 V35"/><path d="M128,47 L134,40"/>
            </g>
        </svg>
    );
}

function CodeIcon() {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-6"
        >
            <path d="m18 16 4-4-4-4" />
            <path d="m6 8-4 4 4 4" />
            <path d="m14.5 4-5 16" />
        </svg>
    );
}

const ConnectedShowcase = ({
                               figmaImageLight,
                               figmaImageDark,
                               codeImage,
                               figmaAlt = "Figma Image",
                               codeAlt = "Code Image",
                               figmaAspect = "aspect-9/11",
                               codeAspect = "aspect-229/220",
                               gap = "gap-25",
                               glowWidth = 10,
                               duration = 7,
                               className,
                           }: ConnectedShowcaseProps) => {
    const uid = useId();
    const baseGradientId = `${uid}-base`;
    const beamGradientId = `${uid}-beam`;

    const containerRef = useRef<HTMLDivElement>(null);
    const leftBadgeRef = useRef<HTMLSpanElement>(null);
    const rightBadgeRef = useRef<HTMLSpanElement>(null);
    const connectorSvgRef = useRef<SVGSVGElement>(null);
    const basePathRef = useRef<SVGPathElement>(null);
    const beamPathRef = useRef<SVGPathElement>(null);
    const beamGradientRef = useRef<SVGLinearGradientElement>(null);

    // Horizontal span of the connector (badge centre to badge centre), in px.
    const [span, setSpan] = useState<{ x1: number; x2: number } | null>(null);

    // Measure the two badges and draw the connector path between them.
    useEffect(() => {
        const container = containerRef.current;
        const leftBadge = leftBadgeRef.current;
        const rightBadge = rightBadgeRef.current;
        const svg = connectorSvgRef.current;
        const basePath = basePathRef.current;
        const beamPath = beamPathRef.current;
        if (!container || !leftBadge || !rightBadge || !svg || !basePath || !beamPath) return;

        const layout = () => {
            const containerRect = container.getBoundingClientRect();
            const l = leftBadge.getBoundingClientRect();
            const r = rightBadge.getBoundingClientRect();

            const x1 = l.left + l.width / 2 - containerRect.left;
            const y1 = l.top + l.height / 2 - containerRect.top;
            const x2 = r.left + r.width / 2 - containerRect.left;
            const y2 = r.top + r.height / 2 - containerRect.top;

            svg.setAttribute("width", String(containerRect.width));
            svg.setAttribute("height", String(containerRect.height));
            svg.setAttribute("viewBox", `0 0 ${containerRect.width} ${containerRect.height}`);

            const midX = (x1 + x2) / 2;
            const d = `M ${x1},${y1} Q ${midX},${y1} ${x2},${y2}`;
            basePath.setAttribute("d", d);
            beamPath.setAttribute("d", d);

            const rx1 = Math.round(x1);
            const rx2 = Math.round(x2);
            setSpan((prev) => (prev && prev.x1 === rx1 && prev.x2 === rx2 ? prev : { x1: rx1, x2: rx2 }));
        };

        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(container);
        return () => ro.disconnect();
    }, []);

    // Slide the glow's gradient window along the connector, in px.
    // Starts fully before the left badge, ends fully past the right badge.
    useEffect(() => {
        const gradient = beamGradientRef.current;
        if (!gradient || !span) return;

        const width = span.x2 - span.x1;
        if (width <= 0) return;
        const glowPx = width * (glowWidth / 100);

        const tween = gsap.fromTo(
            gradient,
            { attr: { x1: span.x1 - glowPx, x2: span.x1 } },
            {
                attr: { x1: span.x2, x2: span.x2 + glowPx },
                duration,
                ease: "none",
                repeat: -1,
            }
        );

        return () => {
            tween.kill();
        };
    }, [span, glowWidth, duration]);

    return (
        <div ref={containerRef} className={cn("relative flex justify-between", gap, className)}>
            {/* LEFT: code card */}
            <div className="relative rounded-r-md border-y border-r">
                <img src={codeImage} alt={codeAlt} loading="lazy" className={cn("w-full rounded-r-md", codeAspect)} />
                <span
                    ref={leftBadgeRef}
                    className="text-card-foreground bg-card absolute top-1/2 right-0 flex size-11 translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border"
                >
                    <CodeIcon />
                </span>
            </div>

            {/* RIGHT: figma card */}
            <div className="relative rounded-l-md border-y border-s">
                <img
                    src={figmaImageLight}
                    alt={figmaAlt}
                    loading="lazy"
                    className={cn("w-full rounded-l-md", figmaAspect, figmaImageDark && "dark:hidden")}
                />
                {figmaImageDark && (
                    <img
                        src={figmaImageDark}
                        alt={figmaAlt}
                        loading="lazy"
                        className={cn("hidden w-full rounded-l-md dark:inline-block", figmaAspect)}
                    />
                )}
                <span
                    ref={rightBadgeRef}
                    className="text-card-foreground bg-card absolute top-1/2 left-0 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border"
                >
                    <BrandIcon />
                </span>
            </div>

            {/* CONNECTOR: faded base line + travelling glow */}
            <svg
                ref={connectorSvgRef}
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute top-0 left-0 -z-1 transform-gpu text-primary"
            >
                <defs>
                    {/* Base line: transparent -> primary/20 -> transparent (like the timeline line) */}
                    <linearGradient
                        id={baseGradientId}
                        gradientUnits="userSpaceOnUse"
                        x1={span?.x1 ?? 0}
                        x2={span?.x2 ?? 1}
                        y1="0"
                        y2="0"
                    >
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                        <stop offset="50%" stopColor="currentColor" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                    </linearGradient>

                    {/* Glow: transparent -> black/white -> orange, with a hard leading edge.
                        x1/x2 are driven by GSAP in px. */}
                    <linearGradient ref={beamGradientRef} id={beamGradientId} gradientUnits="userSpaceOnUse" y1="0" y2="0">
                        <stop offset="0%" stopColor="currentColor" stopOpacity="0" className="text-black dark:text-white" />
                        <stop offset="50%" stopColor="currentColor" className="text-black dark:text-white" />
                        <stop offset="99%" stopColor="currentColor" className="text-orange-500 dark:text-orange-400" />
                        <stop offset="100%" stopColor="currentColor" stopOpacity="0" className="text-orange-500 dark:text-orange-400" />
                    </linearGradient>
                </defs>

                <path ref={basePathRef} stroke={`url(#${baseGradientId})`} strokeWidth="2" strokeLinecap="round" />
                <path
                    ref={beamPathRef}
                    stroke={`url(#${beamGradientId})`}
                    strokeWidth="2"
                    strokeLinecap="round"
                    style={{ visibility: span ? "visible" : "hidden" }} // no flash before first measurement
                />
            </svg>
        </div>
    );
};

export default ConnectedShowcase;