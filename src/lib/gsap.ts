"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
gsap.defaults({ ease: "expo.out", duration: 0.9 });

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const reducedMotion = () => typeof window !== "undefined" && !window.matchMedia(MOTION_OK).matches;
export { gsap, ScrollTrigger, SplitText, useGSAP };
