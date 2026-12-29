"use client";
import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/gsap";

const VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
/** A flame drawn as flat, crisp colour bands, ordered by temperature: ground, tomato, blush, cobalt at the base. */
const FRAG = `precision highp float;
uniform vec2 r;uniform float t,heat,seed;uniform vec3 c0,c1,c2,c3;
vec2 h(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(dot(h(i),f),dot(h(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h(i+vec2(0,1)),f-vec2(0,1)),dot(h(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
float f(vec2 p){return n(p)+.5*n(p*2.03+7.)+.22*n(p*4.1+3.);}
void main(){
  float a=r.x/r.y;vec2 u=gl_FragCoord.xy/r;vec2 p=vec2((u.x-.5)*a,u.y);
  float w=min(a,1.9);
  float rise=t*.55;
  vec2 q=vec2(p.x*1.7+seed,p.y*1.15-rise);
  float d=f(q+vec2(.55*n(q*1.3+t*.12),0.));
  float lick=f(vec2(p.x*3.4+seed*2.,p.y*1.9-rise*1.7));
  float body=1.-pow(abs(p.x)/(w*.62),2.2);
  float v=body*(.62+.36*heat)-p.y*(.98-.18*heat)+d*(.34+.5*p.y)+lick*.17*(.4+p.y);
  float e=max(fwidth(v)*1.1,.0012);
  vec3 c=c0;
  c=mix(c,c1,smoothstep(-e,e,v-.07));
  c=mix(c,c2,smoothstep(-e,e,v-(.40-.10*heat)));
  c=mix(c,c3,smoothstep(-e,e,v-(.72-.34*heat)));
  gl_FragColor=vec4(c,1.);
}`;

export type FlameHandle = { heat: number };

export function Flame({ control, colors = ["--burgundy", "--tomato", "--blush", "--cobalt"], heat = 0.2, seed = 0, className = "" }: { control?: React.RefObject<FlameHandle>; colors?: [string, string, string, string] | string[]; heat?: number; seed?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const palette = colors.join();
  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl || !gl.getExtension("OES_standard_derivatives")) return; // the CSS background remains
    const prog = gl.createProgram()!;
    for (const [type, code] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, "#extension GL_OES_standard_derivatives : enable\n" + FRAG]] as const) {
      const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "p"); gl.vertexAttribPointer(gl.getAttribLocation(prog, "p"), 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const css = getComputedStyle(canvas);
    palette.split(",").forEach((name, i) => {
      const hex = (name.startsWith("--") ? css.getPropertyValue(name) : name).trim().replace("#", "");
      gl.uniform3f(u(`c${i}`), ...([0, 2, 4].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255) as [number, number, number]));
    });
    gl.uniform1f(u("seed"), seed);
    const uT = u("t"), uH = u("heat"), uR = u("r");
    const still = reducedMotion();
    let raf = 0, visible = false, last = 0, time = 3 + seed, h = heat;
    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; time += dt;
      const target = control?.current?.heat ?? heat; h += (target - h) * Math.min(1, dt * 5);
      gl.uniform1f(uT, time); gl.uniform1f(uH, still ? heat : h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (visible && !still) raf = requestAnimationFrame(draw);
    };
    const size = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uR, canvas.width, canvas.height);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(draw);
    });
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible) { last = performance.now(); raf = requestAnimationFrame(draw); } });
    // If the browser drops the context, step aside for the plain background instead of showing a broken canvas.
    const lost = () => { cancelAnimationFrame(raf); canvas.style.visibility = "hidden"; };
    canvas.addEventListener("webglcontextlost", lost);
    size.observe(canvas); seen.observe(canvas);
    return () => { canvas.removeEventListener("webglcontextlost", lost); cancelAnimationFrame(raf); size.disconnect(); seen.disconnect(); };
  }, [control, heat, seed, palette]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} style={{ background: `var(${colors[0]}, ${colors[0]})` }} />;
}
