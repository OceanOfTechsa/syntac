"use client";

import { useRef, useEffect, useState, useId, CSSProperties, ReactNode } from "react";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface FlowStop {
    label: string;
    side?: "top" | "bottom"; // defaults to alternating, starting with "top"
}

interface SourceItem {
    icon: ReactNode;
    text: string;
    /** Milestone labels shown for this item — can differ between items */
    stops: FlowStop[];
    /** Marks this item as the final one — highlights the target node on arrival */
    isLast?: boolean;
}

interface TimelineFlowProps {
    /** Cycled infinitely — icon, text, AND stops swap each loop */
    items: SourceItem[];
    targetIcon: ReactNode;
    targetLabel: string;
    height?: number; // px, total component height
    color?: string; // stop connector / badge highlight color
    glowWidth?: number; // % of the line the glow covers. Smaller = shorter glow
    duration?: number; // seconds for one full pass. Higher = slower
    className?: string;
}

const STOP_INSET = 18; // px from top/bottom edge the pill sits at

export function TimelineFlow({
                                 items,
                                 targetIcon,
                                 targetLabel,
                                 height = 100,
                                 color = "var(--primary)",
                                 glowWidth = 10,
                                 duration = 7,
                                 className,
                             }: TimelineFlowProps) {
    const uid = useId();
    const baseGradientId = `${uid}-base`;
    const beamGradientId = `${uid}-beam`;

    const [activeIndex, setActiveIndex] = useState(0);
    const item = items[activeIndex];
    const stops = item.stops;

    const sourceBoxRef = useRef<HTMLDivElement>(null);
    const sourceTextRef = useRef<HTMLDivElement>(null);
    const middleRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const basePathRef = useRef<SVGPathElement>(null);
    const beamPathRef = useRef<SVGPathElement>(null);
    const baseGradientRef = useRef<SVGLinearGradientElement>(null);
    const beamGradientRef = useRef<SVGLinearGradientElement>(null);
    const stopConnectorRefs = useRef<(SVGPathElement | null)[]>([]);
    const stopBadgeRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const targetRef = useRef<HTMLSpanElement>(null);
    const sizeRef = useRef({ width: 0, height: 0 });

    // Measure the middle area and (re)draw the straight line + each stop's
    // static stub connector, whenever the layout or the stop count changes.
    useEffect(() => {
        const middle = middleRef.current;
        const svg = svgRef.current;
        const basePath = basePathRef.current;
        const beamPath = beamPathRef.current;
        const baseGradient = baseGradientRef.current;
        if (!middle || !svg || !basePath || !beamPath || !baseGradient) return;

        const layout = () => {
            const rect = middle.getBoundingClientRect();
            const w = rect.width;
            const h = rect.height;
            const midY = h / 2;
            sizeRef.current = { width: w, height: h };

            svg.setAttribute("width", String(w));
            svg.setAttribute("height", String(h));
            svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

            const d = `M 0,${midY} L ${w},${midY}`;
            basePath.setAttribute("d", d);
            beamPath.setAttribute("d", d);

            // Base line fades in/out across the full width (transparent -> primary/20 -> transparent)
            baseGradient.setAttribute("x1", "0");
            baseGradient.setAttribute("x2", String(w));

            stops.forEach((stop, i) => {
                const side = stop.side ?? (i % 2 === 0 ? "top" : "bottom");
                const x = ((i + 1) / (stops.length + 1)) * w;
                const y = side === "top" ? STOP_INSET : h - STOP_INSET;
                stopConnectorRefs.current[i]?.setAttribute("d", `M ${x},${midY} L ${x},${y}`);
            });
        };

        layout();
        const ro = new ResizeObserver(layout);
        ro.observe(middle);
        return () => ro.disconnect();
    }, [stops]);

    // One full cycle: kick the source pill, reveal its text with a per-letter
    // blur-in, send the glow across at constant speed (each stop's connector +
    // border briefly flashes as the glow's tip passes, then fades back down on
    // its own), hold, fade out, then swap to the next item and repeat.
    useEffect(() => {
        const sourceBox = sourceBoxRef.current;
        const beamGradient = beamGradientRef.current;
        if (!sourceBox || !beamGradient) return;

        const chars = sourceTextRef.current?.querySelectorAll("[data-char]") ?? [];

        // Places the glow window for progress t (0 -> 1). At t=0 it sits fully
        // off the left edge, at t=1 fully off the right edge. Returns the tip's x.
        const setGlow = (t: number) => {
            const { width } = sizeRef.current;
            const glowPx = width * (glowWidth / 100);
            const tipX = t * (width + glowPx);
            beamGradient.setAttribute("x1", String(tipX - glowPx));
            beamGradient.setAttribute("x2", String(tipX));
            return tipX;
        };

        gsap.set(chars, { opacity: 0, filter: "blur(9px)" });
        setGlow(0);
        stopConnectorRefs.current.forEach((c) => c && gsap.set(c, { strokeOpacity: 0.15 }));
        stopBadgeRefs.current.forEach((b) => b && gsap.set(b, { borderColor: "var(--border)" }));
        if (targetRef.current) gsap.set(targetRef.current, { color: "var(--muted-foreground)" });

        const activated = stops.map(() => false);
        const progress = { t: 0 };

        // Flashes a single stop's connector + badge, then fades them back down
        // shortly after — independent of the main timeline, so it never lingers.
        const flashStop = (i: number) => {
            const connector = stopConnectorRefs.current[i];
            const badge = stopBadgeRefs.current[i];
            const flash = gsap.timeline();
            if (connector) flash.to(connector, { strokeOpacity: 0.9, duration: 0.4, ease: "sine.out" }, 0);
            if (badge) flash.to(badge, { borderColor: color, duration: 0.4, ease: "sine.out" }, 0);
            if (connector) flash.to(connector, { strokeOpacity: 0.15, duration: 0.7, ease: "sine.inOut" }, 0.8);
            if (badge) flash.to(badge, { borderColor: "var(--border)", duration: 0.7, ease: "sine.inOut" }, 0.8);
        };

        const tl = gsap.timeline({
            onComplete: () => setActiveIndex((prev) => (prev + 1) % items.length),
            delay: 0.6,
        });

        // 1. A little kick on the source pill.
        tl.to(sourceBox, { scale: 1.12, duration: 0.22, ease: "power2.out" });
        tl.to(sourceBox, { scale: 1, duration: 0.42, ease: "power2.inOut" });

        // 2. Text reveals letter by letter, out of a blur.
        tl.to(
            chars,
            { opacity: 1, filter: "blur(0px)", duration: 0.55, stagger: 0.035, ease: "sine.out" },
            "-=0.25"
        );

        // 3. The glow travels across at a constant speed, like the timeline line.
        tl.to(
            progress,
            {
                t: 1,
                duration,
                ease: "none",
                onUpdate: () => {
                    const tipX = setGlow(progress.t);
                    const { width } = sizeRef.current;

                    stops.forEach((_, i) => {
                        const stopX = ((i + 1) / (stops.length + 1)) * width;
                        if (!activated[i] && tipX >= stopX) {
                            activated[i] = true;
                            flashStop(i);
                        }
                    });
                },
            },
            "+=0.3"
        );

        // 4. On arrival: if this is the final item, highlight the target node.
        if (item.isLast && targetRef.current) {
            tl.to(targetRef.current, { color: color, duration: 0.4, ease: "sine.out" });
        }

        // 5. Hold on arrival, then fade the text back down. Stops have already
        //    reset themselves individually by this point.
        tl.to({}, { duration: 1.6 });
        tl.to(chars, { opacity: 0, filter: "blur(9px)", duration: 0.5, stagger: 0.02 });
        if (item.isLast && targetRef.current) {
            tl.to(targetRef.current, { color: "var(--muted-foreground)", duration: 0.6, ease: "sine.inOut" }, "<");
        }

        return () => {
            tl.kill();
        };
    }, [activeIndex]); // eslint-disable-line react-hooks/exhaustive-deps

    const nodeStyle: CSSProperties = { height };

    return (
        <div className={cn("flex items-center gap-2", className)} style={nodeStyle}>
            {/* SOURCE — icon + text + stops all cycle through `items` forever */}
            <div ref={sourceBoxRef} className="bg-background flex items-center gap-1.25 rounded-md border px-2 py-1">
                {item.icon}
                <div ref={sourceTextRef} className="font-medium text-sm">
                    {item.text.split("").map((char, i) => (
                        <span key={i} data-char style={{ display: "inline-block" }}>
                          {char === " " ? "\u00A0" : char}
                        </span>
                    ))}
                </div>
            </div>

            {/* MIDDLE: straight line + glow + per-stop connector stubs + pills */}
            <div ref={middleRef} className="relative h-full flex-1">
                {stops.map((stop, i) => {
                    const side = stop.side ?? (i % 2 === 0 ? "top" : "bottom");
                    const leftPct = ((i + 1) / (stops.length + 1)) * 100;
                    return (
                        <span
                            key={stop.label}
                            ref={(el) => {
                                stopBadgeRefs.current[i] = el;
                            }}
                            className={cn(
                                "bg-background absolute inline-flex w-fit shrink-0 -translate-x-1/2 items-center justify-center gap-1 rounded-sm border px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors",
                                side === "top" ? "top-0" : "bottom-0"
                            )}
                            style={{ left: `${leftPct}%` }}
                        >
                          {stop.label}
                        </span>
                    );
                })}

                <svg
                    ref={svgRef}
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="text-primary pointer-events-none absolute top-0 left-0 -z-1 transform-gpu"
                >
                    <defs>
                        {/* Base line: transparent -> primary/20 -> transparent. x1/x2 set in layout(). */}
                        <linearGradient ref={baseGradientRef} id={baseGradientId} gradientUnits="userSpaceOnUse" y1="0" y2="0">
                            <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                            <stop offset="50%" stopColor="currentColor" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                        </linearGradient>

                        {/* Glow: transparent -> black/white -> orange tip. x1/x2 driven by GSAP in px. */}
                        <linearGradient ref={beamGradientRef} id={beamGradientId} gradientUnits="userSpaceOnUse" y1="0" y2="0">
                            <stop offset="0%" stopColor="currentColor" stopOpacity="0" className="text-black dark:text-white" />
                            <stop offset="50%" stopColor="currentColor" className="text-black dark:text-white" />
                            <stop offset="99%" stopColor="currentColor" className="text-orange-500 dark:text-orange-400" />
                            <stop offset="100%" stopColor="currentColor" stopOpacity="0" className="text-orange-500 dark:text-orange-400" />
                        </linearGradient>
                    </defs>

                    {/* faded always-visible base line */}
                    <path ref={basePathRef} stroke={`url(#${baseGradientId})`} strokeWidth="1.5" strokeLinecap="round" />
                    {/* the travelling glow */}
                    <path ref={beamPathRef} stroke={`url(#${beamGradientId})`} strokeWidth="1.5" strokeLinecap="round" />
                    {stops.map((stop, i) => (
                        <path
                            key={stop.label}
                            ref={(el) => {
                                stopConnectorRefs.current[i] = el;
                            }}
                            stroke={color}
                            strokeWidth="1"
                            strokeLinecap="round"
                        />
                    ))}
                </svg>
            </div>

            {/* TARGET — only shown when the active item is marked isLast, fades in/out */}
            <span
                ref={targetRef}
                className={cn(
                    "text-muted-foreground flex flex-col items-center gap-0.5 transition-opacity duration-500",
                    item.isLast ? "opacity-100" : "opacity-0"
                )}
            >
                {targetIcon}
                <span className="text-sm font-medium">{targetLabel}</span>
            </span>
        </div>
    );
}