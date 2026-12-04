"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export default function SmoothScroll() {
    useEffect(() => {
        const lenis = new Lenis({
            duration: 1.2,
            smoothWheel: true,
            wheelMultiplier: 1,
        });

        let animationFrame: number;

        const raf = (time: number) => {
            lenis.raf(time);
            animationFrame = requestAnimationFrame(raf);
        };
        animationFrame = requestAnimationFrame(raf);

        // Re-measure whenever the page height changes
        const resizeObserver = new ResizeObserver(() => lenis.resize());
        resizeObserver.observe(document.body);

        return () => {
            resizeObserver.disconnect();
            cancelAnimationFrame(animationFrame);
            lenis.destroy();
        };
    }, []);

    return null;
}