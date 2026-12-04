"use client";

import { RefObject, useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { useGsap } from "@/lib/gsap/hooks/use-gsap";

interface UseStackedCardsOptions {
    duration?: number;
    hold?: number;
    offsetY?: number;
    scaleStep?: number;
    paused?: boolean;
}

export function useStackedCards(
    containerRef: RefObject<HTMLElement | null>,
    options: UseStackedCardsOptions = {}
) {
    const {
        duration = 1.35,
        hold = 3.2,
        offsetY = 14,
        scaleStep = 0.045,
        paused = false,
    } = options;

    const pausedRef = useRef(paused);
    const hoveredRef = useRef(false);
    const applyRef = useRef<(() => void) | null>(null);

    // React to the prop without rebuilding the timelines
    useEffect(() => {
        pausedRef.current = paused;
        applyRef.current?.();
    }, [paused]);

    useGsap(
        containerRef,
        () => {
            const container = containerRef.current;
            if (!container) return;

            const cards = gsap.utils.toArray<HTMLElement>(container.children);
            if (cards.length < 2) return;

            const VISIBLE = 3;
            const total = cards.length;

            let activeTl: gsap.core.Timeline | null = null;

            const positionProps = (position: number) => {
                const scales = [1, 0.94, 0.88];
                const scale = scales[position] ?? 1 - position * scaleStep;

                return {
                    zIndex: total - position,
                    y: position * offsetY,
                    scale,
                    opacity: position < VISIBLE ? 1 : 0,
                    transformOrigin: "center top",
                };
            };

            cards.forEach((card, i) => {
                gsap.set(card, {
                    ...positionProps(i),
                    force3D: true,
                });
            });

            const master = gsap.timeline({ repeat: -1 });

            // Pause BOTH the master and any in-flight transition
            const apply = () => {
                const shouldPause = hoveredRef.current || pausedRef.current;
                master.paused(shouldPause);
                activeTl?.paused(shouldPause);
            };
            applyRef.current = apply;

            const cycle = () => {
                const front = cards[0];
                const middle = cards[1];
                const back = cards[2];
                const next = cards[3];

                const tl = gsap.timeline({
                    defaults: {
                        ease: "power3.inOut",
                        force3D: true,
                    },
                    onComplete: () => {
                        activeTl = null;

                        cards.push(cards.shift()!);
                        container.appendChild(front);

                        gsap.set(front, {
                            ...positionProps(total - 1),
                            opacity: 0,
                        });

                        cards.forEach((card, i) => {
                            gsap.set(card, { zIndex: total - i });
                        });
                    },
                });
                activeTl = tl;

                tl.to(
                    front,
                    {
                        opacity: 0,
                        scale: 0.96,
                        y: offsetY * 0.4,
                        duration: duration * 0.7,
                        ease: "power2.inOut",
                    },
                    0
                );

                if (middle) {
                    tl.to(
                        middle,
                        { ...positionProps(0), duration },
                        duration * 0.12
                    );
                }

                if (back) {
                    tl.to(
                        back,
                        { ...positionProps(1), duration: duration * 0.95 },
                        duration * 0.18
                    );
                }

                if (next) {
                    gsap.set(next, {
                        ...positionProps(VISIBLE),
                        opacity: 0,
                        scale: 0.82,
                    });

                    tl.to(
                        next,
                        {
                            ...positionProps(2),
                            duration: duration * 0.9,
                            ease: "power2.out",
                        },
                        duration * 0.25
                    );
                }
            };

            master.call(cycle).to({}, { duration: hold + duration });

            const onEnter = () => {
                hoveredRef.current = true;
                apply();
            };
            const onLeave = () => {
                hoveredRef.current = false;
                apply();
            };

            container.addEventListener("mouseenter", onEnter);
            container.addEventListener("mouseleave", onLeave);

            // Respect the initial state (e.g. paused on mount)
            apply();

            return () => {
                container.removeEventListener("mouseenter", onEnter);
                container.removeEventListener("mouseleave", onLeave);
                applyRef.current = null;
                activeTl?.kill();
                master.kill();
            };
        },
        [duration, hold, offsetY, scaleStep]
    );
}