// Usage: node build.mjs <clip.mp4> <outDir> <gsap.min.js> '{"freeze":1.5,"hold":3.5,"name":"MATDAN WILSON","country":"MALAYSIA"}'
// Builds a HyperFrames project: play -> freeze + player intro -> resume from the same frame.
import { execFileSync as run } from "node:child_process";
import fs from "node:fs";
const [clip, out, gsap, json = "{}"] = process.argv.slice(2);
const o = { freeze: 1.5, hold: 3.5, name: "MATDAN WILSON", country: "MALAYSIA", ...JSON.parse(json) };
const probe = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", clip]));
const v = probe.streams.find((s) => s.codec_type === "video");
const hasAudio = probe.streams.some((s) => s.codec_type === "audio");
const [W, H] = [v.width, v.height];
const [n, d] = v.r_frame_rate.split("/").map(Number);
const fps = n / d;
const F = Math.round(o.freeze * fps) / fps, HOLD = Math.round(o.hold * fps) / fps;
const len = Math.floor((v.duration ?? probe.format.duration) * fps) / fps;
const total = len + HOLD, u = Math.min(W, H) / 1080;
fs.mkdirSync(`${out}/assets`, { recursive: true });
fs.copyFileSync(clip, `${out}/assets/clip.mp4`);
fs.copyFileSync(gsap, `${out}/assets/gsap.min.js`);
// Half a frame early, so the still is exactly the frame playback resumes on.
run("ffmpeg", ["-v", "error", "-y", "-ss", String(Math.max(0, F - 0.5 / fps)), "-i", clip, "-frames:v", "1", `${out}/assets/freeze.png`]);
// Impact on the freeze, whoosh on the way out, both synthesised.
run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "aevalsrc='0.75*sin(2*PI*(48*t+9*(1-exp(-14*t))))*exp(-4.5*t)+0.3*(random(0)*2-1)*exp(-38*t)':s=48000:d=1.4", `${out}/assets/hit.wav`]);
run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "anoisesrc=c=pink:a=0.6:d=0.55:r=48000:seed=7", "-af", "highpass=f=350,lowpass=f=5000,afade=t=in:d=0.38:curve=exp,afade=t=out:st=0.4:d=0.15", `${out}/assets/whoosh.wav`]);
const star = Array.from({ length: 28 }, (_, i) => {
  const r = i % 2 ? 1.25 : 2.3, a = (i * Math.PI) / 14 - Math.PI / 2;
  return `${(9.6 + r * Math.cos(a)).toFixed(3)},${(4 + r * Math.sin(a)).toFixed(3)}`;
}).join(" ");
const flag = `<svg viewBox="0 0 28 14"><rect width="28" height="14" fill="#fff"/>${[0,2,4,6,8,10,12].map((y) => `<rect y="${y}" width="28" height="1" fill="#c00"/>`).join("")}<rect width="14" height="8" fill="#006"/><path d="M7.6 1.35A3 3 0 1 0 7.6 6.65A2.65 2.65 0 1 1 7.6 1.35Z" fill="#fc0"/><polygon points="${star}" fill="#fc0"/></svg>`;
const NAME = Math.min(230, 908 / (o.name.length * 0.37)); // one line, fits the safe width
const px = (x) => `${(x * u).toFixed(1)}px`;
const vid = (id, start, dur, from) => `<video id="${id}" class="clip full" src="assets/clip.mp4" data-start="${start}" data-duration="${dur}" data-media-start="${from}" data-track-index="0" playsinline ${hasAudio ? 'data-has-audio="true"' : "muted"}></video>`;
const words = o.name.split(" ").map((w) => `<div class="mask"><div class="word">${w}</div></div>`).join("");
fs.writeFileSync(`${out}/index.html`, `<!doctype html>
<html lang="ms"><head><meta charset="UTF-8"><meta name="viewport" content="width=${W}, height=${H}">
<script src="assets/gsap.min.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000}
#root{position:relative;width:${W}px;height:${H}px;overflow:hidden}
.full{position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover}
#card{z-index:5;overflow:hidden}
#still,#shade,#flash{position:absolute;inset:0;width:100%;height:100%}
#shade{opacity:0;background:linear-gradient(0deg,rgba(3,5,10,.94) 0%,rgba(3,5,10,.72) 28%,rgba(3,5,10,0) 52%)}
#flash{opacity:0;background:#fff}
#info{position:absolute;left:${px(86)};right:${px(86)};bottom:${(H * (H > W ? 0.13 : 0.1)).toFixed(0)}px;color:#fff}
.mask{overflow:hidden}
#name{display:flex;gap:.2em;font-size:${px(NAME)}}
.word{font-family:"League Gothic",sans-serif;line-height:1.05;letter-spacing:.01em;text-transform:uppercase;white-space:nowrap}
#rule{height:${px(10)};width:100%;background:#ffcc00;margin:${px(18)} 0 ${px(30)};transform-origin:left}
#country{display:flex;align-items:center;gap:${px(30)};font-family:"Oswald",sans-serif}
#country svg{width:${px(150)};height:${px(75)};display:block;flex:none}
#country small{display:block;font-size:${px(30)};font-weight:400;letter-spacing:.14em;color:#ffcc00;line-height:1.2}
#country b{display:block;font-size:${px(66)};font-weight:700;letter-spacing:.04em;line-height:1.1}
</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${W}" data-height="${H}">
${F > 0 ? vid("play-before", 0, F, 0) : ""}
<div id="card" class="clip full" data-start="${F}" data-duration="${HOLD}" data-track-index="1">
<img id="still" src="assets/freeze.png" alt=""><div id="shade"></div>
<div id="info"><div id="name">${words}</div><div id="rule"></div><div id="country">${flag}<div><small>COUNTRY</small><b>${o.country}</b></div></div></div>
<div id="flash"></div></div>
${vid("play-after", F + HOLD, len - F, F)}
<audio id="hit" src="assets/hit.wav" data-start="${F}" data-duration="1.4" data-track-index="2" data-volume="0.8"></audio>
<audio id="whoosh" src="assets/whoosh.wav" data-start="${F + HOLD - 0.45}" data-duration="0.55" data-track-index="2" data-volume="0.6"></audio>
</div>
<script>
const tl=gsap.timeline({paused:true}),s=${F},e=${F + HOLD};
tl.fromTo("#flash",{opacity:.85},{opacity:0,duration:.35,ease:"power2.out"},s)
.fromTo("#still",{scale:1},{scale:1.06,duration:.45,ease:"power3.out"},s)
.fromTo("#shade",{opacity:0},{opacity:1,duration:.35},s)
.fromTo(".word",{yPercent:105},{yPercent:0,duration:.45,stagger:.1,ease:"power4.out"},s+.2)
.fromTo("#rule",{scaleX:0},{scaleX:1,duration:.45,ease:"power3.inOut"},s+.5)
.fromTo("#country",{opacity:0,x:${-60 * u}},{opacity:1,x:0,duration:.35,ease:"power3.out"},s+.75)
.to("#info",{x:${-W},duration:.3,ease:"power3.in"},e-.38)
.to("#shade",{opacity:0,duration:.28},e-.33)
.to("#still",{scale:1,duration:.3,ease:"power2.inOut"},e-.35);
window.__timelines=window.__timelines||{};window.__timelines.main=tl;
</script></body></html>`);
fs.writeFileSync(`${out}/hyperframes.json`, "{}\n");
console.log(JSON.stringify({ W, H, fps: v.r_frame_rate, freeze: F, hold: HOLD, len, total, hasAudio }));
