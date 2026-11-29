# FormCoach — complete source for AI editing

FormCoach is a browser fitness app (React 18 + TypeScript + Vite + Tailwind CSS v4) that tracks 112 exercises from a phone camera using MediaPipe and renders an animated 3D muscular male figure for every exercise.

## What the AI should know before editing the avatar

- ALL figure/avatar code lives in **src/App.tsx** (the file below). There are no image or GIF assets for the figure — it is 100% drawn with SVG at runtime from 3D math.
- The person is intentionally a simple, muscular male figure: white skin, white clothing, black page background. Do not add faces, hair, or detailed features.
- Every exercise's motion is produced by a pure function `(phase 0..1, exerciseId) => Joints` in the `MOT` map; `ExFig` projects those 3D joints to 2D every frame.
- Red muscle highlighting: when an exercise targets a body zone, parts drawn with the matching zone key are re-shaded toward `HOT_RGB`.

### Code map (where to edit what)

| What | Location in App.tsx |
| --- | --- |
| Projection + camera (F, SC, FY, PS) | App.tsx line ~? |
| Figure component ExFig (render loop, z-sorting, drag orbit) | App.tsx line ~1558 |
| Yaw / initial view angle | App.tsx line ~1565 |
| Muscle-highlight color hotShade + HOT_RGB | App.tsx line ~? |
| Muscle zone map TZONE (which zones glow red per template) | App.tsx line ~1384 |
| Motion generators map MOT (every exercise animation) | App.tsx line ~1332 |
| Floor/base pose builder floorBase (17 joint coordinates) | App.tsx line ~385 |
| Push-up generators genPush (12 distinct variants) | App.tsx line ~492 |
| Torso slice-loft TOR_SL (7 cross-sections) | App.tsx line ~1697 |
| Shorts/hip slice-loft HIP_SL | App.tsx line ~1712 |
| Closed Catmull-Rom bezier path crPath | App.tsx line ~? |
| Tapered bone strokes bone() (limb widths, darkening, hot zones) | App.tsx line ~? |
| i18n strings STR | App.tsx line ~7 |
| Detection templates T (MediaPipe landmark angle rules) | App.tsx line ~115 |
| Exercise list EX_DEFS (112 exercises) | App.tsx line ~238 |
| Difficulty overrides LVL_OVR | App.tsx line ~2068 |

### Constraints to keep while editing

- Keep the component exports and prop signatures unchanged so the rest of the app keeps working.
- Keep all motion functions inside `[min,max]` joint bounds so figures never leave their canvas.
- Keep the i18n pattern: every user-facing string exists in both `en` and `bn`.
- Keep the footer marker `Made by FormCoach · 2026 · v2.2` intact.

## Files

### src/App.tsx (the whole app)

```tsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import heroImg from "./assets/hero-gym.jpg";

/* ============================================================
   i18n — English & Bangla
   ============================================================ */
const STR = {
  en: {
    tagline: "Real-time form correction from your phone camera",
    liveDemo: "Trainer view", app: "Workout", lang: "বাংলা",
    start: "Start", pause: "Pause", resume: "Resume", reset: "Reset", finish: "Finish", back: "Back",
    reps: "Reps", formScore: "Form score", feedback: "Live feedback", depth: "Range", time: "Time",
    searchPh: "Search 150+ exercises...", all: "All", hold: "Hold (s)",
    chooseEx: "Choose an exercise", startCam: "Start camera", camOn: "Camera on", camOff: "Camera off",
    camHint: "Prop your phone so your whole body is visible, then press Start camera.",
    modelLoad: "Loading pose engine...", modelFail: "Pose engine unavailable — running in simulation mode. Open on a device with a camera + internet for live tracking.",
    ready: "Ready when you are", tracking: "Tracking", standby: "Standby",
    summary: "Session summary", clean: "Clean reps", faulty: "Needs work", tip: "Coach tip",
    repLog: "Rep log", noReps: "No reps yet. Start the set to log reps.",
    good: "Great rep! Full range, clean form.", shallow: "Too shallow — go through the full range.", fast: "Too fast — control the tempo.",
    goDeeper: "Deeper!", slowDown: "Slow down", fullRange: "Full range!", niceReset: "Nice, reset",
    noEx: "No exercises match your search.",
    goal: "Goal", sets: "Set", repTarget: "Target",
    disclaimer: "For fitness guidance only, not medical advice.",
    heroTitle: "Your phone is now a personal form coach",
    heroSub: "Point your camera at yourself while you train. FormCoach counts your reps, watches your joint angles, and corrects your form in real time, in English or Bangla.",
    cta: "Start training",
    feat1T: "Real-time correction", feat1S: "Instant cues the moment your form breaks, mid-rep.",
    feat2T: "150+ exercises", feat2S: "Squats to yoga poses, each with its own detection rules.",
    feat3T: "Bangla + English", feat3S: "Full interface and spoken cues in both languages.",
    noSignup: "No signup · Runs in your browser",
    drag360: "Drag to orbit · full 360°",
    details: "Details", about: "About this exercise", howTo: "How to do it", muscles: "Muscles worked",
    level: "Level", close: "Close", startSet: "Start set", tapHint: "Tap any exercise to see how it's done",
    lvl1: "Beginner", lvl2: "Intermediate", lvl3: "Advanced",
    aiCoach: "AI Coach", plannerS: "Tell the coach your goal — it builds your routine with sets, reps and rest.",
    gMuscle: "Build muscle", gFat: "Lose fat", gMob: "Mobility",
    daysLbl: "Days / week", genPlan: "Generate my plan", planFor: "Your plan",
    savePlan: "Save plan", planSaved: "Saved ✓", savedPlan: "Saved plan",
    chatT: "Ask the coach", askPh: "Ask about reps, sets, exercises...",
    clear: "Clear", hotHint: "Red glow = muscles this exercise targets",
    dayW: "Day", noSave: "Generate a plan first, then save it.",
    coachHi: "Hi! I'm your FormCoach AI. Ask me about reps, sets or any exercise — or build a plan beside me.",
    agreeT: "Before you start", agreeP: "FormCoach gives fitness guidance only. It is not a medical device and is not medically approved. No liability is accepted for any injury, loss or damage caused by using this app.",
    agreeL1: "Stop immediately if you feel pain, dizziness or shortness of breath.",
    agreeL2: "Consult a doctor before starting any exercise program, especially if you are pregnant or have a medical condition.",
    agreeBtn: "I understand & agree", agreeFoot: "By continuing you accept full responsibility for your own training.",
    formCheck: "Form check · step by step", stepDoneAll: "Sequence complete ✓ — repeat it!", stepHoldS: "s",
  },
  bn: {
    tagline: "ফোনের ক্যামেরা দিয়ে সরাসরি ফর্ম সংশোধন",
    liveDemo: "ট্রেইনার ভিউ", app: "ওয়ার্কআউট", lang: "English",
    start: "শুরু", pause: "বিরতি", resume: "চালু", reset: "রিসেট", finish: "শেষ", back: "পেছনে",
    reps: "রেপ", formScore: "ফর্ম স্কোর", feedback: "সরাসরি প্রতিক্রিয়া", depth: "রেঞ্জ", time: "সময়",
    searchPh: "১৫০+ ব্যায়াম খুঁজুন...", all: "সব", hold: "ধরে রাখুন (সে)",
    chooseEx: "একটি ব্যায়াম বাছুন", startCam: "ক্যামেরা চালু করুন", camOn: "ক্যামেরা চালু", camOff: "ক্যামেরা বন্ধ",
    camHint: "ফোন এমনভাবে রাখুন যাতে পুরো শরীর দেখা যায়, তারপর ক্যামেরা চালু করুন।",
    modelLoad: "পোজ ইঞ্জিন লোড হচ্ছে...", modelFail: "পোজ ইঞ্জিন পাওয়া যায়নি — সিমুলেশন মোডে চলছে। লাইভ ট্র্যাকিংয়ের জন্য ক্যামেরা ও ইন্টারনেটযুক্ত ডিভাইসে খুলুন।",
    ready: "আপনি প্রস্তুত হলে শুরু করুন", tracking: "ট্র্যাকিং", standby: "স্ট্যান্ডবাই",
    summary: "সেশন সারসংক্ষেপ", clean: "নিখুঁত রেপ", faulty: "সংশোধন দরকার", tip: "কোচ পরামর্শ",
    repLog: "রেপ লগ", noReps: "এখনও কোনো রেপ নেই। সেট শুরু করুন।",
    good: "দারুণ! পূর্ণ রেঞ্জ, পরিচ্ছন্ন ফর্ম।", shallow: "খুব অগভীর — পূর্ণ রেঞ্জে যান।", fast: "খুব দ্রুত — ধীরে করুন।",
    goDeeper: "আরও নিচে!", slowDown: "ধীরে করুন", fullRange: "পূর্ণ রেঞ্জ!", niceReset: "দারুণ, রিসেট",
    noEx: "আপনার খোঁজার সাথে কোনো ব্যায়াম মেলেনি।",
    goal: "লক্ষ্য", sets: "সেট", repTarget: "টার্গেট",
    disclaimer: "শুধুমাত্র ফিটনেস নির্দেশনা, চিকিৎসা পরামর্শ নয়।",
    heroTitle: "আপনার ফোন এখন ব্যক্তিগত ফর্ম কোচ",
    heroSub: "ব্যায়াম করার সময় ক্যামেরা নিজের দিকে তাক করুন। FormCoach রেপ গুনবে, আপনার জয়েন্টের কোণ দেখবে এবং বাংলা বা ইংরেজিতে তাৎক্ষণিক ফর্ম সংশোধন করবে।",
    cta: "শুরু করুন",
    feat1T: "তাৎক্ষণিক সংশোধন", feat1S: "ফর্ম ভাঙার মুহূর্তেই সতর্কবার্তা, রেপের মাঝপথে।",
    feat2T: "১৫০+ ব্যায়াম", feat2S: "স্কোয়াট থেকে যোগ — প্রতিটির নিজস্ব ডিটেকশন নিয়ম।",
    feat3T: "বাংলা + English", feat3S: "পুরো ইন্টারফেস ও কণ্ঠস্বর দুই ভাষাতেই।",
    noSignup: "সাইনআপ লাগবে না · ব্রাউজারেই চলে",
    drag360: "ঘুরিয়ে দেখুন · সম্পূর্ণ ৩৬০°",
    details: "বিস্তারিত", about: "এই ব্যায়াম সম্পর্কে", howTo: "কীভাবে করবেন", muscles: "যেসব পেশি কাজ করে",
    level: "লেভেল", close: "বন্ধ", startSet: "সেট শুরু করুন", tapHint: "বিস্তারিত দেখতে যেকোনো ব্যায়ামে চাপ দিন",
    lvl1: "সহজ", lvl2: "মাঝারি", lvl3: "কঠিন",
    aiCoach: "এআই কোচ", plannerS: "কোচকে আপনার লক্ষ্য বলুন — সে সেট, রেপ ও বিরতিসহ রুটিন বানিয়ে দেবে।",
    gMuscle: "পেশি বাড়ানো", gFat: "ওজন কমানো", gMob: "ফ্লেক্সিবিলিটি",
    daysLbl: "দিন / সপ্তাহ", genPlan: "আমার প্ল্যান বানাও", planFor: "আপনার প্ল্যান",
    savePlan: "প্ল্যান সেভ", planSaved: "সেভ হয়েছে ✓", savedPlan: "সেভ করা প্ল্যান",
    chatT: "কোচকে জিজ্ঞেস করুন", askPh: "রেপ, সেট, ব্যায়াম নিয়ে জিজ্ঞেস করুন...",
    clear: "মুছুন", hotHint: "লাল রং = এই ব্যায়ামের টার্গেট পেশি",
    dayW: "দিন", noSave: "আগে প্ল্যান বানান, তারপর সেভ করুন।",
    coachHi: "হাই! আমি আপনার FormCoach এআই। রেপ, সেট বা যেকোনো ব্যায়াম নিয়ে জিজ্ঞেস করুন — আর পাশে প্ল্যান বানান।",
    agreeT: "শুরু করার আগে", agreeP: "FormCoach শুধুমাত্র ফিটনেস নির্দেশনা দেয়। এটি কোনো মেডিকেল ডিভাইস নয় এবং চিকিৎসাগতভাবে অনুমোদিত নয়। এই অ্যাপ ব্যবহারে কোনো আঘাত, ক্ষতি বা অপকারিতা হলে তার জন্য কোনো দায় গ্রহণ করা হবে না।",
    agreeL1: "ব্যথা, মাথা ঘোরা বা শ্বাসকষ্ট হলে সাথে সাথে থামুন।",
    agreeL2: "যেকোনো ব্যায়াম প্রোগ্রাম শুরুর আগে ডাক্তারের পরামর্শ নিন — বিশেষ করে গর্ভবতী হলে বা শারীরিক সমস্যা থাকলে।",
    agreeBtn: "আমি বুঝেছি ও সম্মত", agreeFoot: "চালিয়ে গেলে আপনার নিজের প্রশিক্ষণের পূর্ণ দায় আপনি নিচ্ছেন।",
    formCheck: "ফর্ম চেক · ধাপে ধাপে", stepDoneAll: "ধাপ সম্পূর্ণ ✓ — আবার করুন!", stepHoldS: " সে",
  },
};

/* ============================================================
   Exercise engine — templates drive real angle math
   ============================================================ */
interface TplInfo {
  lvl: 1 | 2 | 3;
  m: readonly string[]; mb: readonly string[];
  d: { en: string; bn: string };
  s: { en: readonly string[]; bn: readonly string[] };
}

interface Template {
  key: string;
  primary: readonly [number, number, number];
  secondary?: readonly [number, number, number];
  down: number; up: number;
  invert?: boolean;
  hold?: boolean;
  cue: { en: string; bn: string };
  info: TplInfo;
}

const T = {
  squat: { key: "squat", primary: [23, 25, 27], secondary: [11, 23, 25], down: 100, up: 160, cue: { en: "Squat deeper, hips to knee height", bn: "আরও নিচে, নিতম্ব হাঁটুর সমান" }, info: {
    lvl: 1, m: ["Quads", "Glutes", "Hamstrings", "Core"], mb: ["উরুর সামনে", "নিতম্ব", "হ্যামস্ট্রিং", "কোর"],
    d: { en: "The king of lower-body moves. Your hip, knee and ankle angles are tracked live — a rep counts only when you reach depth with control and stand all the way up.", bn: "নিচের শরীরের সবচেয়ে গুরুত্বপূর্ণ ব্যায়াম। নিতম্ব, হাঁটু ও গোড়ালির কোণ লাইভ ট্র্যাক হয় — নিয়ন্ত্রণের সাথে গভীরে গিয়ে পুরো সোজা হলেই রেপ গোনা হবে।" },
    s: { en: ["Stand feet shoulder-width, toes slightly out", "Brace your core and sit hips back and down", "Drive through the heels to stand tall"], bn: ["পা কাঁধের চওড়ায়, আঙুল হালকা বাইরে", "কোর টাইট করে নিতম্ব পেছনে ও নিচে নামুন", "গোড়ালিতে চাপ দিয়ে সোজা দাঁড়ান"] },
  } },
  lunge: { key: "lunge", primary: [23, 25, 27], down: 100, up: 160, cue: { en: "Back knee closer to the floor", bn: "পেছনের হাঁটু মেঝের কাছে" }, info: {
    lvl: 1, m: ["Quads", "Glutes", "Balance"], mb: ["উরুর সামনে", "নিতম্ব", "ভারসাম্য"],
    d: { en: "Single-leg strength and balance. The front knee angle decides rep quality — aim for both knees at 90° and a tall torso.", bn: "এক পায়ের শক্তি ও ভারসাম্যের ব্যায়াম। সামনের হাঁটুর কোণ রেপের মান ঠিক করে — দুই হাঁটু ৯০ ডিগ্রিতে ও ধড় সোজা রাখুন।" },
    s: { en: ["Step forward and lower straight down", "Front knee stacks over the ankle", "Push back to standing through the front heel"], bn: ["সামনে পা ফেলে সোজা নিচে নামুন", "সামনের হাঁটু গোড়ালির ঠিক ওপর থাকবে", "সামনের গোড়ালিতে চাপ দিয়ে উঠে আসুন"] },
  } },
  hinge: { key: "hinge", primary: [11, 23, 25], down: 75, up: 155, invert: true, cue: { en: "Hinge from the hips, flat back", bn: "নিতম্ব থেকে ঝুঁকুন, পিঠ সোজা" }, info: {
    lvl: 2, m: ["Hamstrings", "Glutes", "Lower back"], mb: ["হ্যামস্ট্রিং", "নিতম্ব", "পিঠের নিচভাগ"],
    d: { en: "The hip-dominant pattern behind deadlifts and swings. We watch your torso-to-thigh angle: hinge until the hamstrings load, keep the back flat.", bn: "ডেডলিফট ও সুইংয়ের মূল প্যাটার্ন। ধড় ও উরুর কোণ দেখা হয়: হ্যামস্ট্রিংয়ে টান অনুভব করুন, পিঠ সোজা রাখুন।" },
    s: { en: ["Soft knees, weight in the heels", "Push hips back, chest slides forward", "Squeeze the glutes to return upright"], bn: ["হাঁটু নরম, ওজন গোড়ালিতে", "নিতম্ব পেছনে, বুক সামনে এগিয়ে দিন", "নিতম্ব চেপে সোজা হয়ে উঠুন"] },
  } },
  pushup: { key: "pushup", primary: [11, 13, 15], down: 95, up: 158, cue: { en: "Chest lower, elbows to 90°", bn: "বুক নিচে, কনুই ৯০ ডিগ্রি" }, info: {
    lvl: 2, m: ["Chest", "Shoulders", "Triceps", "Core"], mb: ["বুক", "কাঁধ", "ট্রাইসেপস", "কোর"],
    d: { en: "Full-body pressing strength. Reps count when your elbows reach 90° and the body stays one straight line from head to heels.", bn: "সম্পূর্ণ শরীরের প্রেস শক্তি। কনুই ৯০ ডিগ্রিতে নামলে ও মাথা থেকে পা পর্যন্ত শরীর সরলরেখায় থাকলেই রেপ গোনা হয়।" },
    s: { en: ["Hands under shoulders, body rigid", "Lower until the elbows hit 90°", "Press the floor away to full lockout"], bn: ["হাত কাঁধের নিচে, শরীর শক্ত", "কনুই ৯০ ডিগ্রি পর্যন্ত নামুন", "মেঝে ঠেলে পুরো উপরে উঠুন"] },
  } },
  press: { key: "press", primary: [11, 13, 15], down: 100, up: 165, invert: true, cue: { en: "Press fully overhead", bn: "পুরোপুরি উপরে তুলুন" }, info: {
    lvl: 2, m: ["Shoulders", "Triceps", "Upper chest"], mb: ["কাঁধ", "ট্রাইসেপস", "বুকের ওপরভাগ"],
    d: { en: "Vertical pushing power. Detection is inverted here: the rep completes when the arm angle opens to a full overhead lockout.", bn: "উপরের দিকে ঠেলার শক্তি। হাত পুরোপুরি উপরে সোজা হয়ে লকআউট হলেই একটি রেপ সম্পূর্ণ হয়।" },
    s: { en: ["Elbows slightly in front of the weight", "Press up and slightly back", "Finish with biceps by the ears"], bn: ["কনুই ওজনের সামান্য সামনে থাকবে", "উপরে ও সামান্য পেছনে ঠেলুন", "কানের পাশে বাহু এনে শেষ করুন"] },
  } },
  row: { key: "row", primary: [11, 13, 15], down: 95, up: 150, invert: true, cue: { en: "Pull elbow back, squeeze", bn: "কনুই পেছনে টানুন, চেপে ধরুন" }, info: {
    lvl: 2, m: ["Lats", "Mid-back", "Biceps"], mb: ["পিঠের পাশ", "পিঠের মধ্যভাগ", "বাইসেপস"],
    d: { en: "Horizontal pulling for a strong back. Hinge over, then drive the elbow past the ribs — elbow angle decides a clean rep.", bn: "শক্ত পিঠের জন্য টানার ব্যায়াম। ঝুঁকে কনুই পাঁজরের পাশ দিয়ে টানুন — কনুইয়ের কোণ দেখে রেপ গোনা হয়।" },
    s: { en: ["Hinge to about 45°, back flat", "Pull the elbow back, squeeze the shoulder blade", "Lower with control — no swinging"], bn: ["প্রায় ৪৫° ঝুঁকে, পিঠ সোজা", "কনুই পেছনে টেনে কাঁধের হাড় চেপে ধরুন", "নিয়ন্ত্রণে নামান — ঝাঁকুনি নয়"] },
  } },
  lateral: { key: "lateral", primary: [11, 13, 15], down: 25, up: 85, invert: true, cue: { en: "Raise to shoulder height", bn: "কাঁধের উচ্চতায় তুলুন" }, info: {
    lvl: 1, m: ["Side delts", "Traps"], mb: ["কাঁধের পাশ", "কাঁধের ওপরভাগ"],
    d: { en: "Shoulder isolation done right. Raise only to shoulder height — the rep counts between 25° and 85° so swinging past it doesn't score.", bn: "কাঁধের নির্দিষ্ট ব্যায়াম। কাঁধের উচ্চতা পর্যন্তই তুলুন — ২৫° থেকে ৮৫°-এর মধ্যে রেপ গোনা হয়, ঝাঁকিয়ে ওপরে তুললে নয়।" },
    s: { en: ["Lead with the elbows, slight bend", "Raise to shoulder height and pause", "Lower slowly — that's half the rep"], bn: ["কনুই দিয়ে শুরু করুন, সামান্য ভাঁজ", "কাঁধের উচ্চতায় তুলে থামুন", "ধীরে নামান — এটাই অর্ধেক রেপ"] },
  } },
  curl: { key: "curl", primary: [11, 13, 15], down: 60, up: 150, invert: true, cue: { en: "Curl higher, elbow still", bn: "আরও উপরে, কনুই স্থির" }, info: {
    lvl: 1, m: ["Biceps", "Forearms"], mb: ["বাইসেপস", "শাঁকা"],
    d: { en: "Classic arm builder. The elbow stays pinned at your side — only the forearm angle changes between 60° and full contraction.", bn: "হাতের ক্লাসিক ব্যায়াম। কনুই পাশে স্থির থাকবে — শুধু কনুইয়ের নিচের অংশ ৬০° থেকে পুরো ভাঁজ পর্যন্ত নড়বে।" },
    s: { en: ["Elbows glued to the ribs", "Curl up without swinging", "Squeeze at the top, lower slow"], bn: ["কনুই পাঁজরে লাগানো থাকুক", "ঝাঁকুনি ছাড়া উপরে তুলুন", "উপরে চেপে ধরুন, ধীরে নামান"] },
  } },
  bridge: { key: "bridge", primary: [11, 23, 25], down: 100, up: 165, invert: true, cue: { en: "Lift hips higher", bn: "নিতম্ব আরও উঁচু" }, info: {
    lvl: 1, m: ["Glutes", "Hamstrings", "Core"], mb: ["নিতম্ব", "হ্যামস্ট্রিং", "কোর"],
    d: { en: "Glute and hamstring builder that's kind to the back. Hips must open past 165° for a rep — lift higher than feels necessary.", bn: "নিতম্ব ও হ্যামস্ট্রিংয়ের ব্যায়াম, পিঠের জন্য নিরাপদ। রেপ গোনার জন্য নিতম্ব ১৬৫°-র বেশি খুলতে হবে — মনে হলেও আরও উঁচুতে তুলুন।" },
    s: { en: ["Feet flat, heels close to the hips", "Push through the heels, lift hips high", "Hold the squeeze for 1s at the top"], bn: ["পা শক্ত মেঝেতে, গোড়ালি নিতম্বের কাছে", "গোড়ালিতে চাপ দিয়ে নিতম্ব তুলুন", "উপরে ১ সেকেন্ড চেপে ধরুন"] },
  } },
  coreH: { key: "coreH", primary: [11, 23, 25], down: 150, up: 185, hold: true, cue: { en: "Body straight, core tight", bn: "শরীর সোজা, কোর টাইট" }, info: {
    lvl: 1, m: ["Core", "Shoulders", "Glutes"], mb: ["কোর", "কাঁধ", "নিতম্ব"],
    d: { en: "Timed holds that forge a rigid core. We monitor the shoulder-hip-ankle line — the timer keeps running only while your body stays straight.", bn: "সময়ভিত্তিক কোর ব্যায়াম। কাঁধ-নিতম্ব-গোড়ালির সরলরেখা দেখা হয় — শরীর সোজা থাকলেই টাইমার চলবে।" },
    s: { en: ["Elbows under shoulders (or arms straight)", "Ribs down, glutes tight", "Keep breathing — never hold your breath"], bn: ["কনুই কাঁধের ঠিক নিচে", "পাঁজর নিচে, নিতম্ব টাইট", "শ্বাস চালিয়ে যান — বন্ধ করবেন না"] },
  } },
  plankLow: { key: "plankLow", primary: [23, 25, 27], down: 150, up: 185, hold: true, cue: { en: "Hold hips level", bn: "নিতম্ব সমান রাখুন" }, info: {
    lvl: 2, m: ["Lower abs", "Hip flexors"], mb: ["পেটের নিচভাগ", "নিতম্বের সামনে"],
    d: { en: "Core work from the ground with moving legs. Keep the hips level and the low back pressed into the floor while the legs do the work.", bn: "মেঝেতে শুয়ে পা নাড়ার কোর ব্যায়াম। নিতম্ব সমান রাখুন ও পিঠের নিচভাগ মেঝেতে চাপা থাকুক, কাজ করবে পা।" },
    s: { en: ["Press the low back into the floor", "Legs long and fully controlled", "No rushing — the tempo is the exercise"], bn: ["পিঠের নিচভাগ মেঝেতে চাপ দিন", "পা লম্বা ও পুরো নিয়ন্ত্রিত", "তাড়াহুড়ো নয় — গতি নিয়ন্ত্রণই ব্যায়াম"] },
  } },
  stretch: { key: "stretch", primary: [11, 23, 25], down: 100, up: 175, hold: true, cue: { en: "Breathe and relax into it", bn: "শ্বাস নিন, শিথিল হন" }, info: {
    lvl: 1, m: ["Full body", "Hips", "Spine"], mb: ["সম্পূর্ণ শরীর", "নিতম্ব", "মেরুদণ্ড"],
    d: { en: "Guided mobility holds. Breathe into the position — we track the opening angle so you gently deepen as the hold progresses.", bn: "নমনীয়তার ব্যায়াম। অবস্থানে শ্বাস নিন — কোণ ট্র্যাক হয়, ধরে রাখার সাথে সাথে ধীরে গভীর করুন।" },
    s: { en: ["Ease into the shape — no bouncing", "Breathe slow: 4s in, 6s out", "Sink a little deeper on each exhale"], bn: ["আস্তে অবস্থানে যান — লাফাবেন না", "ধীর শ্বাস: ৪ সেকেন্ড নিন, ৬ সেকেন্ড ছাড়ুন", "প্রতি শ্বাস ছাড়ার সময় সামান্য গভীরে যান"] },
  } },
  calf: { key: "calf", primary: [23, 25, 27], down: 160, up: 175, invert: true, cue: { en: "Rise onto the toes", bn: "পায়ের আঙুলের ওপর উঠুন" }, info: {
    lvl: 1, m: ["Calves", "Ankles"], mb: ["পায়ের গোড়ালি", "গোড়ালির সন্ধি"],
    d: { en: "Lower-leg strength and ankle spring. Rise fully onto the toes — the knee-ankle-toe angle decides when a rep counts.", bn: "গোড়ালির শক্তি ও অ্যাংকলের স্প্রিং। পায়ের আঙুলের ওপর পুরোপুরি উঠুন — হাঁটু-গোড়ালি-আঙুলের কোণ দেখে রেপ গোনা হয়।" },
    s: { en: ["Stand tall, feet hip-width", "Rise slowly all the way to the top", "Lower with a 2-second tempo"], bn: ["সোজা দাঁড়ান, পা কাঁধের চওড়া", "ধীরে সবচেয়ে ওপরে উঠুন", "২ সেকেন্ড করে নামুন"] },
  } },
  jack: { key: "jack", primary: [11, 23, 25], down: 120, up: 170, invert: true, cue: { en: "Full jump, arms overhead", bn: "পুরো লাফ, হাত মাথার ওপর" }, info: {
    lvl: 1, m: ["Full body", "Heart", "Shoulders"], mb: ["সম্পূর্ণ শরীর", "হৃদয়", "কাঁধ"],
    d: { en: "The classic full-body warm-up. Arms overhead and feet wide both count — shoulder and hip opening is tracked for every jump.", bn: "সম্পূর্ণ শরীরের ক্লাসিক ওয়ার্ম-আপ। হাত মাথার ওপর ও পা চওড়া — প্রতিটি লাফে কাঁধ ও নিতম্বের খোলা কোণ ট্র্যাক হয়।" },
    s: { en: ["Jump the feet wide, arms overhead", "Land soft on the mid-foot", "Keep a steady, repeatable rhythm"], bn: ["পা চওড়া করে লাফ, হাত মাথার ওপর", "মাঝ পায়ে নরমভাবে নামুন", "সমান ও স্থির ছন্দ রাখুন"] },
  } },
  pullup: { key: "pullup", primary: [11, 13, 15], down: 95, up: 160, invert: true, cue: { en: "Pull your chin over the bar", bn: "থুতনি বারের ওপরে আনুন" }, info: {
    lvl: 2, m: ["Lats", "Biceps", "Forearms"], mb: ["পিঠের পাশ", "বাইসেপস", "শাঁকা"],
    d: { en: "The king of upper-body pulling. Hang from the bar and pull until your chin clears it — elbow and shoulder angles decide a clean rep.", bn: "উপরের শরীরের টানের সবচেয়ে গুরুত্বপূর্ণ ব্যায়াম। বার থেকে ঝুলে থুতনি বারের ওপরে তুলুন — কনুই ও কাঁধের কোণ দেখে রেপ গোনা হয়।" },
    s: { en: ["Grip the bar slightly wider than shoulders", "Pull up until the chin clears the bar", "Lower with control — no swinging"], bn: ["কাঁধের সামান্য চওড়ায় বার ধরুন", "থুতনি বারের ওপরে না আসা পর্যন্ত টানুন", "নিয়ন্ত্রণে নামুন — ঝাঁকুনি নয়"] },
  } },
  deadH: { key: "deadH", primary: [11, 13, 15], down: 95, up: 160, hold: true, cue: { en: "Hold the hang, shoulders active", bn: "ঝুলে থাকুন, কাঁধ সক্রিয়" }, info: {
    lvl: 1, m: ["Grip", "Shoulders", "Lats"], mb: ["গ্রিপ", "কাঁধ", "পিঠের পাশ"],
    d: { en: "A dead hang builds grip strength and decompresses the spine. Simply hold the bar with active shoulders — the timer tracks your hold.", bn: "ডেড হ্যাং গ্রিপ শক্তি বাড়ায় ও মেরুদণ্ড স্ট্রেচ করে। কাঁধ সক্রিয় রেখে বার ধরে থাকুন — টাইমার আপনার সময় গুনবে।" },
    s: { en: ["Grip the bar shoulder-width", "Pull the shoulders slightly down (active hang)", "Breathe steadily and hold"], bn: ["কাঁধের চওড়ায় বার ধরুন", "কাঁধ সামান্য নিচে টানুন (অ্যাক্টিভ হ্যাং)", "নিয়মিত শ্বাস নিয়ে ধরে থাকুন"] },
  } },
  hangR: { key: "hangR", primary: [11, 23, 25], down: 70, up: 160, invert: true, cue: { en: "Lift knees to the chest", bn: "হাঁটু বুকের কাছে তুলুন" }, info: {
    lvl: 2, m: ["Core", "Hip flexors"], mb: ["কোর", "নিতম্বের সামনে"],
    d: { en: "Hanging core strength. From a dead hang, raise your knees (or legs) with control — hip angle decides whether a rep counts.", bn: "ঝুলন্ত অবস্থায় কোরের ব্যায়াম। ডেড হ্যাং থেকে নিয়ন্ত্রণে হাঁটু (বা পা) তুলুন — নিতম্বের কোণ দেখে রেপ গোনা হয়।" },
    s: { en: ["Hang tall, shoulders packed down", "Raise knees toward the chest", "Lower slowly — no swinging"], bn: ["সোজা ঝুলুন, কাঁধ নিচে স্থির", "হাঁটু বুকের দিকে তুলুন", "ধীরে নামুন — ঝাঁকুনি নয়"] },
  } },
  dip: { key: "dip", primary: [11, 13, 15], down: 95, up: 158, cue: { en: "Lower until elbows hit 90°", bn: "কনুই ৯০ ডিগ্রি পর্যন্ত নামুন" }, info: {
    lvl: 2, m: ["Triceps", "Chest", "Shoulders"], mb: ["ট্রাইসেপস", "বুক", "কাঁধ"],
    d: { en: "Upper-body pressing on parallel bars. Lower until the elbows reach 90°, keep the torso upright, then press back to lockout.", bn: "প্যারালাল বারে উপরের শরীরের ঠেলা। কনুই ৯০ ডিগ্রি পর্যন্ত নামুন, ধড় সোজা রাখুন, তারপর উপরে উঠুন।" },
    s: { en: ["Support yourself on the bars, arms straight", "Lean slightly forward and lower down", "Press back up to a full lockout"], bn: ["বারে ঝুলে সোজা হাতে দাঁড়ান", "সামান্য সামনে ঝুঁকে নিচে নামুন", "পুরো সোজা হাত হওয়া পর্যন্ত উঠুন"] },
  } },
  burpee: { key: "burpee", primary: [11, 23, 25], down: 100, up: 165, cue: { en: "Chest to floor, then explode up", bn: "বুক মেঝেতে, তারপর লাফিয়ে ওঠুন" }, info: {
    lvl: 2, m: ["Full body", "Heart", "Chest"], mb: ["সম্পূর্ণ শরীর", "হৃদয়", "বুক"],
    d: { en: "The ultimate no-equipment conditioner. Squat, kick back to a plank, snap the feet in and explode upward — every phase is tracked.", bn: "যন্ত্রহীন কন্ডিশনিংয়ের সেরা ব্যায়াম। স্কোয়াট, প্ল্যাংকে পা ফেলুন, আবার নিচে এনে লাফিয়ে উঠুন — প্রতিটি ধাপ ট্র্যাক হয়।" },
    s: { en: ["Squat down, hands reach the floor", "Kick the feet back to a rigid plank", "Feet in, then jump up explosively"], bn: ["স্কোয়াটে নেমে হাত মেঝেতে আনুন", "পা পেছনে ফেলে শক্ত প্ল্যাংকে যান", "পা এনে লাফিয়ে উপরে উঠুন"] },
  } },
  lsit: { key: "lsit", primary: [11, 23, 25], down: 95, up: 160, hold: true, cue: { en: "Legs straight and lifted", bn: "পা সোজা ও উঁচুতে" }, info: {
    lvl: 3, m: ["Core", "Hip flexors", "Triceps"], mb: ["কোর", "নিতম্বের সামনে", "ট্রাইসেপস"],
    d: { en: "A gymnastics staple. Support on your hands and hold both legs straight out in front — the L-shape must hold for the timer to run.", bn: "জিমন্যাস্টিকের ক্লাসিক ব্যায়াম। হাতে ভর দিয়ে দুই পা সোজা সামনে লম্বা করে ধরে রাখুন — L আকৃতি থাকলেই টাইমার চলবে।" },
    s: { en: ["Hands supported, shoulders pressed down", "Lift both straight legs to parallel", "Keep breathing and hold the L"], bn: ["হাতে ভর, কাঁধ নিচে চাপা", "দুই পা সোজা করে সমান্তরালে তুলুন", "শ্বাস নিতে থাকুন, L ধরে রাখুন"] },
  } },
  soccer: { key: "soccer", primary: [11, 23, 25], down: 145, up: 160, cue: { en: "Stay light on your toes, strike through the ball", bn: "পায়ের আঙুলে হালকা থাকুন, বলের মধ্য দিয়ে স্ট্রাইক করুন" }, info: {
    lvl: 1, m: ["Quads", "Glutes", "Balance", "Coordination"], mb: ["উরুর সামনে", "নিতম্ব", "ভারসাম্য", "কোঅর্ডিনেশন"],
    d: { en: "Ball-mastery drills from the pitch. Hip and leg angles decide when a touch or strike counts — plant, swing through, recover.", bn: "মাঠের বল-মাস্টারি ড্রিল। নিতম্ব ও পায়ের কোণ দেখে টাচ বা স্ট্রাইক গোনা হয় — প্লান্ট, সুইং, রিকভার।" },
    s: { en: ["Feet light, knees soft, ball in front", "Strike or touch through the ball", "Recover to a balanced stance"], bn: ["পা হালকা, হাঁটু নরম, বল সামনে", "বলের মধ্য দিয়ে স্ট্রাইক বা টাচ", "ভারসাম্যে ফিরে আসুন"] },
  } },
  cricket: { key: "cricket", primary: [11, 13, 15], down: 120, up: 160, cue: { en: "Watch the ball, swing with a straight arm", bn: "বলের দিকে চোখ রাখুন, সোজা হাতে সুইং করুন" }, info: {
    lvl: 1, m: ["Forearms", "Shoulders", "Core", "Balance"], mb: ["শাঁকা", "কাঁধ", "কোর", "ভারসাম্য"],
    d: { en: "Batting and bowling drills. The front elbow angle tracks your swing — a clean drive or delivery needs full extension and a steady head.", bn: "ব্যাটিং ও বোলিং ড্রিল। সামনের কনুইয়ের কোণ আপনার সুইং ট্র্যাক করে — পরিষ্কার ড্রাইভ বা ডেলিভারিতে পূর্ণ এক্সটেনশন ও স্থির মাথা লাগে।" },
    s: { en: ["Stance set, eyes level, hands ready", "Swing or rotate with control", "Recover to a balanced finish"], bn: ["স্ট্যান্স সেট, চোখ সমান, হাত প্রস্তুত", "নিয়ন্ত্রণে সুইং বা ঘূর্ণন", "ভারসাম্যের সাথে শেষ করুন"] },
  } },
  basket: { key: "basket", primary: [11, 13, 15], down: 105, up: 165, invert: true, cue: { en: "Extend fully, snap the wrist", bn: "পুরোপুরি লম্বা হয়ে হাত ছাড়ুন" }, info: {
    lvl: 2, m: ["Shoulders", "Triceps", "Calves", "Coordination"], mb: ["কাঁধ", "ট্রাইসেপস", "গোড়ালি", "কোঅর্ডিনেশন"],
    d: { en: "Court drills that build explosive legs and shooting touch. The elbow angle decides your release — full extension scores a clean rep.", bn: "কোর্টের ড্রিল — এক্সপ্লোসিভ পা ও শুটিং টাচ দুটোই বাড়ায়। কনুইয়ের কোণ রিলিজ ঠিক করে — পূর্ণ এক্সটেনশনেই পরিষ্কার রেপ।" },
    s: { en: ["Athletic stance, ball ready", "Extend fully and release", "Follow through, land soft"], bn: ["অ্যাথলেটিক স্ট্যান্স, বল প্রস্তুত", "পুরো লম্বা হয়ে রিলিজ", "ফলো-থ্রু, নরমে নামুন"] },
  } },
  footb: { key: "footb", primary: [11, 13, 15], down: 110, up: 160, invert: true, cue: { en: "Rotate the hips, drive the throw", bn: "নিতম্ব ঘুরিয়ে থ্রো ড্রাইভ করুন" }, info: {
    lvl: 2, m: ["Shoulders", "Core", "Arms"], mb: ["কাঁধ", "কোর", "হাত"],
    d: { en: "Gridiron fundamentals. Wind up, rotate the hips and drive the throw — shoulder rotation and arm extension are tracked live.", bn: "আমেরিকান ফুটবলের বেসিক। উইন্ড-আপ, নিতম্ব ঘুরিয়ে থ্রো — কাঁধের ঘূর্ণন ও হাতের এক্সটেনশন লাইভ ট্র্যাক হয়।" },
    s: { en: ["Grip and wind up", "Rotate hips and drive the throw", "Follow through"], bn: ["গ্রিপ করে উইন্ড-আপ", "নিতম্ব ঘুরিয়ে থ্রো", "ফলো-থ্রু"] },
  } },
} as const;

const EX_DEFS: [string, string, string, Template, number?, number?][] = [
  ["Bodyweight Squat","বডিওয়েট স্কোয়াট","Squat",T.squat],["Air Squat","এয়ার স্কোয়াট","Squat",T.squat],
  ["Goblet Squat","গবলেট স্কোয়াট","Squat",T.squat],["Sumo Squat","সুমো স্কোয়াট","Squat",T.squat],
  ["Narrow Squat","ন্যারো স্কোয়াট","Squat",T.squat],["Plié Squat","প্লিয়ে স্কোয়াট","Squat",T.squat],
  ["Squat Pulse","স্কোয়াট পালস","Squat",T.squat,105,125],["Half Squat","হাফ স্কোয়াট","Squat",T.squat,130,165],
  ["Deep Squat Hold","ডিপ স্কোয়াট হোল্ড","Squat",{...T.squat,hold:true},100,120],["Prisoner Squat","প্রিজনার স্কোয়াট","Squat",T.squat],
  ["Cossack Squat","কোস্যাক স্কোয়াট","Squat",T.squat],["Box Squat","বক্স স্কোয়াট","Squat",T.squat],
  ["Wall Sit","ওয়াল সিট","Squat",{...T.squat,hold:true},85,105],["Jump Squat","জাম্প স্কোয়াট","Squat",T.squat],
  ["Curtsy Squat","কার্টসি স্কোয়াট","Squat",T.squat],["Sissy Squat","সিসি স্কোয়াট","Squat",T.squat],
  ["Heel-Elevated Squat","হিল-এলিভেটেড স্কোয়াট","Squat",T.squat],["Tempo Squat","টেম্পো স্কোয়াট","Squat",T.squat],
  ["Forward Lunge","ফরওয়ার্ড লাঞ্জ","Lunge",T.lunge],["Reverse Lunge","রিভার্স লাঞ্জ","Lunge",T.lunge],
  ["Walking Lunge","ওয়াকিং লাঞ্জ","Lunge",T.lunge],["Side Lunge","সাইড লাঞ্জ","Lunge",T.lunge],
  ["Curtsy Lunge","কার্টসি লাঞ্জ","Lunge",T.lunge],["Split Squat","স্প্লিট স্কোয়াট","Lunge",T.lunge],
  ["Bulgarian Split Squat","বুলগেরিয়ান স্প্লিট স্কোয়াট","Lunge",T.lunge],["Jumping Lunge","জাম্পিং লাঞ্জ","Lunge",T.lunge],
  ["Lunge Pulse","লাঞ্জ পালস","Lunge",T.lunge,105,125],["Stationary Lunge","স্টেশনারি লাঞ্জ","Lunge",T.lunge],
  ["Elevated Rear-Foot Split Squat","এলিভেটেড রিয়ার-ফুট স্প্লিট স্কোয়াট","Lunge",T.lunge],
  ["Lateral Lunge Hold","ল্যাটারাল লাঞ্জ হোল্ড","Lunge",{...T.lunge,hold:true},100,120],
  ["Deficit Reverse Lunge","ডেফিসিট রিভার্স লাঞ্জ","Lunge",T.lunge],["Clock Lunge","ক্লক লাঞ্জ","Lunge",T.lunge],
  ["Good Morning","গুড মর্নিং","Hinge",T.hinge],["Romanian Deadlift","রোমানিয়ান ডেডলিফট","Hinge",T.hinge],
  ["Single-Leg RDL","সিঙ্গেল-লেগ আরডিএল","Hinge",T.hinge],["Hip Hinge Drill","হিপ হিঞ্জ ড্রিল","Hinge",T.hinge],
  ["Kettlebell Swing","কেটলবেল সুইং","Hinge",T.hinge],["Broad Jump","ব্রড জাম্প","Hinge",T.hinge],
  ["Standing Forward Fold","স্ট্যান্ডিং ফরওয়ার্ড ফোল্ড","Hinge",T.hinge],["Dumbbell Deadlift","ডাম্বেল ডেডলিফট","Hinge",T.hinge],
  ["Stiff-Leg Deadlift","স্টিফ-লেগ ডেডলিফট","Hinge",T.hinge],["Hip Thrust","হিপ থ্রাস্ট","Hinge",T.bridge],
  ["Glute Bridge","গ্লুট ব্রিজ","Hinge",T.bridge],["Single-Leg Glute Bridge","সিঙ্গেল-লেগ গ্লুট ব্রিজ","Hinge",T.bridge],
  ["Push-up","পুশ-আপ","Push",T.pushup],["Knee Push-up","নি পুশ-আপ","Push",T.pushup],
  ["Wide Push-up","ওয়াইড পুশ-আপ","Push",T.pushup],["Diamond Push-up","ডায়মন্ড পুশ-আপ","Push",T.pushup],
  ["Incline Push-up","ইনক্লাইন পুশ-আপ","Push",T.pushup],["Decline Push-up","ডিক্লাইন পুশ-আপ","Push",T.pushup],
  ["Pike Push-up","পাইক পুশ-আপ","Push",T.pushup],["Hindu Push-up","হিন্দু পুশ-আপ","Push",T.pushup],
  ["Push-up Hold","পুশ-আপ হোল্ড","Push",{...T.pushup,hold:true},85,100],
  ["Archer Push-up","আর্চার পুশ-আপ","Push",T.pushup],["Explosive Push-up","এক্সপ্লোসিভ পুশ-আপ","Push",T.pushup],
  ["Tempo Push-up","টেম্পো পুশ-আপ","Push",T.pushup],
  ["Overhead Press","ওভারহেড প্রেস","Press",T.press],["Arnold Press","আর্নল্ড প্রেস","Press",T.press],
  ["Front Raise","ফ্রন্ট রেইজ","Press",T.lateral],["Lateral Raise","ল্যাটারাল রেইজ","Press",T.lateral],
  ["Shoulder Press","শোল্ডার প্রেস","Press",T.press],["Push Press","পুশ প্রেস","Press",T.press],
  ["Landmine Press","ল্যান্ডমাইন প্রেস","Press",T.press],["Z Press","জেড প্রেস","Press",T.press],
  ["Single-Arm Press","সিঙ্গেল-আর্ম প্রেস","Press",T.press],["Bottoms-Up Press","বটমস-আপ প্রেস","Press",T.press],
  ["Bent-Over Row","বেন্ট-ওভার রো","Pull",T.row],["Single-Arm Row","সিঙ্গেল-আর্ম রো","Pull",T.row],
  ["Upright Row","আপরাইট রো","Pull",T.row],["Renegade Row","রেনেগেড রো","Pull",T.row],
  ["Face Pull","ফেস পুল","Pull",T.row],["Band Pull-Apart","ব্যান্ড পুল-অ্যাপার্ট","Pull",T.row],
  ["Inverted Row","ইনভার্টেড রো","Pull",T.row],["Curl to Press","কার্ল টু প্রেস","Pull",T.curl],
  ["Biceps Curl","বাইসেপস কার্ল","Arms",T.curl],["Hammer Curl","হ্যামার কার্ল","Arms",T.curl],
  ["Concentration Curl","কনসেনট্রেশন কার্ল","Arms",T.curl],["Triceps Kickback","ট্রাইসেপস কিকব্যাক","Arms",T.curl],
  ["Overhead Triceps Extension","ওভারহেড ট্রাইসেপস এক্সটেনশন","Arms",T.curl],["Reverse Curl","রিভার্স কার্ল","Arms",T.curl],
  ["Plank","প্ল্যাংক","Core",T.coreH],["Side Plank","সাইড প্ল্যাংক","Core",T.coreH],
  ["High Plank","হাই প্ল্যাংক","Core",T.coreH],["Bird Dog","বার্ড ডগ","Core",T.coreH],
  ["Dead Bug","ডেড বাগ","Core",T.coreH],["Hollow Hold","হলো হোল্ড","Core",T.coreH],
  ["Mountain Climber","মাউন্টেন ক্লাইম্বার","Core",T.plankLow],["Superman Hold","সুপারম্যান হোল্ড","Core",T.coreH],
  ["V-Sit Hold","ভি-সিট হোল্ড","Core",T.coreH],["Flutter Kicks","ফ্লাটার কিকস","Core",T.plankLow],
  ["Leg Raises","লেগ রেইজেস","Core",T.plankLow],["Russian Twist","রাশিয়ান টুইস্ট","Core",T.coreH],
  ["Downward Dog","ডাউনওয়ার্ড ডগ","Yoga",T.stretch],["Warrior I","ওয়ারিয়র ওয়ান","Yoga",T.lunge],
  ["Warrior II","ওয়ারিয়র টু","Yoga",{...T.lunge,hold:true}],["Chair Pose","চেয়ার পোজ","Yoga",{...T.squat,hold:true},120,145],
  ["Crescent Lunge","ক্রিসেন্ট লাঞ্জ","Yoga",T.lunge],["Triangle Pose","ট্রায়াঙ্গেল পোজ","Yoga",T.stretch],
  ["Low Lunge Stretch","লো লাঞ্জ স্ট্রেচ","Yoga",{...T.lunge,hold:true}],["Pigeon Pose","পিজিয়ন পোজ","Yoga",T.stretch],
  ["Standing Side Bend","স্ট্যান্ডিং সাইড বেন্ড","Yoga",T.stretch],["Cat-Cow","ক্যাট-কাউ","Yoga",T.stretch],
  ["Child's Pose","চাইল্ড পোজ","Yoga",T.stretch],["Runner's Lunge","রানার্স লাঞ্জ","Yoga",T.lunge],
  ["Jumping Jack","জাম্পিং জ্যাক","Cardio",T.jack],["High Knees","হাই নিস","Cardio",T.jack],
  ["Calf Raise","কাফ রেইজ","Cardio",T.calf],["Single-Leg Calf Raise","সিঙ্গেল-লেগ কাফ রেইজ","Cardio",T.calf],
  ["Wall Calf Stretch","ওয়াল কাফ স্ট্রেচ","Cardio",T.calf],["Step-Up","স্টেপ-আপ","Cardio",T.lunge],
  ["Squat Jump","স্কোয়াট জাম্প","Cardio",T.squat],["Skater Hop","স্কেটার হপ","Cardio",T.lunge],
  ["Pull-up","পুল-আপ","Calisthenics",T.pullup],["Chin-up","চিন-আপ","Calisthenics",T.pullup],
  ["Wide Pull-up","ওয়াইড পুল-আপ","Calisthenics",T.pullup],["Close-Grip Pull-up","ক্লোজ-গ্রিপ পুল-আপ","Calisthenics",T.pullup],
  ["Commando Pull-up","কমান্ডো পুল-আপ","Calisthenics",T.pullup],["Negative Pull-up","নেগেটিভ পুল-আপ","Calisthenics",T.pullup],
  ["Dead Hang","ডেড হ্যাং","Calisthenics",T.deadH],["Hanging Knee Raise","হ্যাংিং নি রেইজ","Calisthenics",T.hangR],
  ["Hanging Leg Raise","হ্যাংিং লেগ রেইজ","Calisthenics",T.hangR],["Toes-to-Bar","টোজ-টু-বার","Calisthenics",T.hangR],
  ["Archer Pull-up","আর্চার পুল-আপ","Calisthenics",T.pullup],["Bodyweight Dip","বডিওয়েট ডিপ","Calisthenics",T.dip],
  ["Bench Dip","বেঞ্চ ডিপ","Calisthenics",T.dip],["L-Sit Hold","এল-সিট হোল্ড","Calisthenics",T.lsit],
  ["Typewriter Pull-up","টাইপরাইটার পুল-আপ","Calisthenics",T.pullup],["Scapular Pull-up","স্ক্যাপুলার পুল-আপ","Calisthenics",T.pullup],
  ["Kipping Pull-up","কিপিং পুল-আপ","Calisthenics",T.pullup],["L-Sit Pull-up","এল-সিট পুল-আপ","Calisthenics",T.pullup],
  ["Straight Bar Dip","স্ট্রেট বার ডিপ","Calisthenics",T.dip],["Chest-to-Bar Pull-up","চেস্ট-টু-বার পুল-আপ","Calisthenics",T.pullup],
  ["Burpee","বার্পি","Calisthenics",T.burpee],["Pistol Squat","পিস্টল স্কোয়াট","Calisthenics",T.squat],
  ["Hanging Windshield Wiper","হ্যাংিং উইন্ডশিল্ড ওয়াইপার","Calisthenics",T.hangR],["Hanging Bicycle Crunch","হ্যাংিং বাইসাইকেল ক্রাঞ্চ","Calisthenics",T.hangR],
  ["Pull-up Hold","পুল-আপ হোল্ড","Calisthenics",T.deadH],["Jumping Pull-up","জাম্পিং পুল-আপ","Calisthenics",T.pullup],
  ["Sole Taps","সোল ট্যাপস","Soccer",T.soccer],["Toe Taps","টো ট্যাপস","Soccer",T.soccer],
  ["Inside-Foot Pass","ইনসাইড-ফুট পাস","Soccer",T.soccer],["Instep Drive Shot","ইনস্টেপ শট","Soccer",T.soccer],
  ["Side-Foot Volley","সাইড-ফুট ভলি","Soccer",T.soccer],["Body Feint Dribble","বডি ফেইন্ট ড্রিবল","Soccer",T.soccer],
  ["Step-Over Dribble","স্টেপ-ওভার ড্রিবল","Soccer",T.soccer],
  ["Batting Stance","ব্যাটিং স্ট্যান্স","Cricket",T.cricket],["Straight Drive","স্ট্রেট ড্রাইভ","Cricket",T.cricket],
  ["Pull Shot","পুল শট","Cricket",T.cricket],["Bowling Action","বোলিং অ্যাকশন","Cricket",T.cricket],
  ["Jump Shot","জাম্প শট","Basketball",T.basket],["Crossover Dribble","ক্রসওভার ড্রিবল","Basketball",T.basket],
  ["Layup","লেআপ","Basketball",T.basket],["Defensive Shuffle","ডিফেন্সিভ শাফল","Basketball",T.basket],
  ["Quarterback Throw","কোয়ার্টারব্যাক থ্রো","Football",T.footb],["Three-Point Stance","থ্রি-পয়েন্ট স্ট্যান্স","Football",T.footb],
  ["Route & Catch","রুট অ্যান্ড ক্যাচ","Football",T.footb],
];

/* ============================================================
   Figures — true-3D articulated human rig; orbiting camera (360°),
   per-template motion generators, depth-shaded rendering
   ============================================================ */
function shade(hex: string, k = 0.28): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v * (1 - k));
  return `#${((f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, "0")}`;
}
function tint(hex: string, k = 0.35): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v + (255 - v) * k);
  return `#${((f((n >> 16) & 255) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).padStart(6, "0")}`;
}

type V3 = [number, number, number];
type Joints = Record<string, V3>;
const v3 = (x: number, y: number, z: number): V3 => [x, y, z];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const nrm3 = (a: V3): V3 => mul3(a, 1 / (len3(a) || 1));
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mix3 = (a: V3, b: V3, k: number): V3 => add3(a, mul3([b[0] - a[0], b[1] - a[1], b[2] - a[2]], k));
const wave = (p: number) => (1 - Math.cos(p * Math.PI * 2)) / 2;
const D2R = Math.PI / 180;

const TORSO = 24, THIGH = 20.5, SHIN = 19.5, UPARM = 12.5, FOREARM = 11.5, HEAD_R = 5.7;

function ik(a: V3, b: V3, l1: number, l2: number, pole: V3): V3 {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3;
  let d = len3(ab);
  const dir = d > 1e-4 ? mul3(ab, 1 / d) : v3(0, -1, 0);
  d = Math.min(d, (l1 + l2) * 0.999);
  const h = Math.sqrt(Math.max(0.04, l1 * l1 - (d * d) / 4));
  let pv = [pole[0] - dir[0] * dot3(pole, dir), pole[1] - dir[1] * dot3(pole, dir), pole[2] - dir[2] * dot3(pole, dir)] as V3;
  const pl = len3(pv);
  pv = pl > 1e-3 ? mul3(pv, 1 / pl) : v3(0, 0, 1);
  return add3(add3(a, mul3(dir, d / 2)), mul3(pv, h));
}
const chestOf = (pel: V3, lean: number, sway = 0): V3 =>
  v3(pel[0] + sway, pel[1] + Math.cos(lean) * TORSO, pel[2] + Math.sin(lean) * TORSO);
function headChain(che: V3, lean: number, tilt = 0): [V3, V3] {
  const a = lean + tilt;
  const nec: V3 = v3(che[0], che[1] + Math.cos(a) * 7, che[2] + Math.sin(a) * 7);
  return [nec, v3(nec[0], nec[1] + Math.cos(a) * 5.2, nec[2] + Math.sin(a) * 5.2)];
}
type BaseArgs = {
  pel: V3; lean: number; feet: [V3, V3]; toes: [V3, V3]; haL: V3; haR: V3;
  epL: V3; epR: V3; kpL?: V3; kpR?: V3; tilt?: number; sway?: number;
};
function buildBase({ pel, lean, feet, toes, haL, haR, epL, epR, kpL, kpR, tilt = 0, sway = 0 }: BaseArgs): Joints {
  const che = chestOf(pel, lean, sway);
  const [nec, hed] = headChain(che, lean, tilt);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  const hiL = add3(pel, [-4.5, -2, 0]), hiR = add3(pel, [4.5, -2, 0]);
  return {
    pel, che, nec, hed, shL, elL: ik(shL, haL, UPARM, FOREARM, epL), haL, shR,
    elR: ik(shR, haR, UPARM, FOREARM, epR), haR,
    hiL, knL: ik(hiL, feet[0], THIGH, SHIN, kpL ?? v3(0, 0, 1)), anL: feet[0], toL: toes[0],
    hiR, knR: ik(hiR, feet[1], THIGH, SHIN, kpR ?? v3(0, 0, 1)), anR: feet[1], toR: toes[1],
  };
}
function floorBase(pel: V3, che: V3, hed: V3, shL: V3, shR: V3, haL: V3, haR: V3, epL: V3, epR: V3, hiL: V3, hiR: V3, anL: V3, anR: V3, toL: V3, toR: V3, kpL: V3, kpR: V3): Joints {
  const nec: V3 = v3((che[0] + hed[0]) / 2, (che[1] + hed[1]) / 2 + 1, (che[2] + hed[2]) / 2);
  return {
    pel, che, nec, hed, shL, elL: ik(shL, haL, UPARM, FOREARM, epL), haL, shR,
    elR: ik(shR, haR, UPARM, FOREARM, epR), haR,
    hiL, knL: ik(hiL, anL, THIGH, SHIN, kpL), anL, toL,
    hiR, knR: ik(hiR, anR, THIGH, SHIN, kpR), anR, toR,
  };
}

/* ---- motion generators (p = cycle phase 0..1, v = per-exercise variant) ---- */
function genSquat(p: number, v: number): Joints {
  if (v === 133) {
    const w = wave(p);
    const pel = v3(0, 45 - 25 * w, 0);
    const lean = 14 * D2R * (0.3 + w);
    const che = chestOf(pel, lean);
    return buildBase({
      pel, lean,
      feet: [v3(-7, 12 + 12 * w, -24 - 5 * w), v3(4.5, 4 - w, 1)],
      toes: [v3(-7, 9.5 + 12 * w, -31 - 5 * w), v3(4.5, 1.5 - w, 9)],
      haL: v3(-6, che[1] - 2, 16), haR: v3(6, che[1] - 2, 16),
      epL: v3(-0.4, -0.4, 0.4), epR: v3(0.4, -0.4, 0.4),
      kpL: v3(0, 0.3, -1), kpR: v3(0, 0, 1),
    });
  }
  const w = wave(p);
  const av = v % 4;
  const D = [19, 12, 25, 16][av];
  const spread = 5.5 + (v % 3);
  const pel = v3(0, 45 - D * w, 0);
  const lean = (8 + (av === 2 ? 8 : 3) + (v % 3)) * D2R * (0.25 + w);
  const che = chestOf(pel, lean);
  let haL: V3, haR: V3, epL: V3, epR: V3, tilt = -0.25 * w;
  if (av === 0) {
    haL = v3(-3.5, che[1] - 3 + 8 * w, 14); haR = v3(3.5, che[1] - 3 + 8 * w, 14);
    epL = v3(-0.3, -0.55, 0.7); epR = v3(0.3, -0.55, 0.7);
  } else if (av === 1) {
    haL = v3(-7, che[1] + 15, -3); haR = v3(7, che[1] + 15, -3);
    epL = v3(-0.6, 0.2, -0.8); epR = v3(0.6, 0.2, -0.8);
  } else if (av === 2) {
    haL = v3(-5.5, che[1] + 24, 3); haR = v3(5.5, che[1] + 24, 3);
    epL = v3(-0.5, -0.4, 0.4); epR = v3(0.5, -0.4, 0.4);
    tilt = 0.2 * w;
  } else {
    haL = v3(5, che[1] + 9, 5); haR = v3(-5, che[1] + 9, 5);
    epL = v3(0.5, -0.5, 0.4); epR = v3(-0.5, -0.5, 0.4);
  }
  return buildBase({
    pel, lean, feet: [v3(-spread, 4, 0), v3(spread, 4, 0)], toes: [v3(-spread, 1.5, 8.5), v3(spread, 1.5, 8.5)],
    haL, haR, epL, epR, tilt,
  });
}
function genLunge(p: number, v: number): Joints {
  const w = wave(p);
  const av = v % 4;
  const drop = [12, 16, 9, 13][av];
  const pel = v3(0, 44.5 - drop * w, av === 1 ? -2 - 3 * w : 2 - 2 * w);
  const lean = (8 + (av === 1 ? 10 : 4)) * D2R * (0.2 + w);
  const che = chestOf(pel, lean);
  const backLift = av === 1 ? 9 * w : 11 * w;
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  let haL: V3, haR: V3, epL: V3, epR: V3;
  if (v === 93 || v === 96 || v === 98) {
    haL = v3(-4.5, che[1] + 21, 2); haR = v3(4.5, che[1] + 21, 2);
    epL = v3(-0.5, 0.5, -0.2); epR = v3(0.5, 0.5, -0.2);
  } else if (v === 94) {
    haL = v3(-30, che[1] + 2.8, 0); haR = v3(30, che[1] + 2.8, 0);
    epL = v3(-18, 3.2, 0); epR = v3(18, 3.2, 0);
  } else if (av === 2) {
    haL = v3(-9.6, che[1] - 15 + 1.5 * w, 2); haR = v3(9.6, che[1] - 15 + 1.5 * w, 2);
    epL = v3(-7.5, 0.4, 0.4); epR = v3(7.5, 0.4, 0.4);
  } else if (av === 3) {
    haL = v3(-5, che[1] - 8 + 10 * w, 9 - 6 * w); haR = v3(5, che[1] - 8 + 10 * (1 - w), 9 - 6 * (1 - w));
    epL = v3(-0.5, -0.6, 0.3); epR = v3(0.5, -0.6, 0.3);
  } else {
    haL = v3(-4, che[1] - 13 + 3 * w, 7 + 2 * w); haR = v3(4, che[1] - 13 + 3 * w, 5);
    epL = v3(-0.4, -0.8, 0.3); epR = v3(0.4, -0.8, 0.3);
  }
  void shL; void shR;
  return buildBase({
    pel, lean, feet: [v3(-1.5, 4, 12), v3(1.5, 4 + backLift, -16)],
    toes: [v3(-1.5, 1.5, 20), v3(1.5, 1.5 + backLift, -23)],
    haL, haR, epL, epR, kpL: v3(0, 0, 1), kpR: v3(0, -1, 0.15), tilt: -0.2,
  });
}
function genHinge(p: number, v: number): Joints {
  const w = wave(p);
  const av = v % 3;
  const deep = av !== 1;
  const pel = v3(0, 44.5 - 5 * w, -6 * w);
  const lean = (deep ? (av === 2 ? 40 : 50) : 30) * D2R * (0.2 + 0.8 * w);
  const che = chestOf(pel, lean);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  const reach = av === 2 ? 12 : 16;
  const haL = deep
    ? v3(-2.5 - (av === 2 ? 2 : 0), Math.min(che[1] - 20, 22), Math.min(che[2] + reach, 15))
    : v3(shL[0] - 0.8, shL[1] - 20, shL[2] + 2);
  const haR = deep
    ? v3(2.5 + (av === 2 ? 2 : 0), Math.min(che[1] - 20, 22), Math.min(che[2] + reach, 15))
    : v3(shR[0] + 0.8, shR[1] - 20, shR[2] + 2);
  const spread = av === 2 ? 7.5 : 5.5;
  return buildBase({
    pel, lean, feet: [v3(-spread, 4, -2), v3(spread, 4, -2)], toes: [v3(-spread, 1.5, 6.5), v3(spread, 1.5, 6.5)],
    haL, haR, epL: v3(-0.3, -0.5, -0.7), epR: v3(0.3, -0.5, -0.7), tilt: 0.3,
  });
}
function genPush(p: number, v: number): Joints {
  const k = v - 44;
  const w = wave(p);
  const ep: V3 = v3(-1, -0.15, -0.25);
  const epo = mul3(ep, -1) as V3;
  if (k === 1) {
    const dy = 4 * w;
    return floorBase(
      v3(0, 12 - 3 * w, 0), v3(0, 16 - 4.5 * w, 22), v3(0, 18 - 5 * w, 33),
      v3(-6.5, 17 - 4.5 * w, 23), v3(6.5, 17 - 4.5 * w, 23),
      v3(-7, 3, 34), v3(7, 3, 34), ep, epo,
      v3(-3.5, 11 - 3 * w, -14), v3(3.5, 11 - 3 * w, -14),
      v3(-3, 9, -33), v3(3, 9, -33), v3(-3, 6.5, -38), v3(3, 6.5, -38),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 2) {
    const dy = 6 * w;
    return floorBase(
      v3(0, 20 - 5 * w, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - dy, 35.5),
      v3(-6.5, 24.5 - dy, 25), v3(6.5, 24.5 - dy, 25),
      v3(-11.5, 3, 34), v3(11.5, 3, 34),
      v3(-1.2, -0.1, -0.15), v3(1.2, -0.1, -0.15),
      v3(-3.5, 19 - 5 * w, 0), v3(3.5, 19 - 5 * w, 0),
      v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 3) {
    const dy = 6.5 * w;
    return floorBase(
      v3(0, 20 - 5 * w, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - dy, 35.5),
      v3(-6.5, 24.5 - dy, 25), v3(6.5, 24.5 - dy, 25),
      v3(-1.6, 3, 34), v3(1.6, 3, 34),
      v3(-1.5, -0.05, 0.15), v3(1.5, -0.05, 0.15),
      v3(-3.5, 19 - 5 * w, 0), v3(3.5, 19 - 5 * w, 0),
      v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 4) {
    const dy = 4 * w;
    return floorBase(
      v3(0, 13 - 3 * w, 2), v3(0, 21 - 4 * w, 20), v3(0, 24 - 5 * w, 31),
      v3(-6.5, 22 - 4 * w, 21), v3(6.5, 22 - 4 * w, 21),
      v3(-6.5, 14, 38), v3(6.5, 14, 38),
      v3(-1, -0.3, -0.2), v3(1, -0.3, -0.2),
      v3(-3.5, 12 - 3 * w, -10), v3(3.5, 12 - 3 * w, -10),
      v3(-2.5, 5, -40), v3(2.5, 5, -40), v3(-2.5, 1, -45), v3(2.5, 1, -45),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 5) {
    const dy = 5 * w;
    return floorBase(
      v3(0, 19 - 4 * w, -2), v3(0, 22 - 5 * w, 24), v3(0, 23 - 6 * w, 35),
      v3(-6.5, 23.5 - 5 * w, 25), v3(6.5, 23.5 - 5 * w, 25),
      v3(-7, 3, 36), v3(7, 3, 36), ep, epo,
      v3(-3.5, 18 - 4 * w, -6), v3(3.5, 18 - 4 * w, -6),
      v3(-2.5, 13, -48), v3(2.5, 13, -48), v3(-2.5, 12, -52), v3(2.5, 12, -52),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 6) {
    const dy = 3.5 * w;
    return floorBase(
      v3(0, 25 - 2 * w, -2), v3(0, 20 - dy, 26), v3(0, 16.5 - 5 * w, 35),
      v3(-6.5, 21 - dy, 27), v3(6.5, 21 - dy, 27),
      v3(-6.5, 3, 38), v3(6.5, 3, 38),
      v3(-1.2, -0.2, 0.3), v3(1.2, -0.2, 0.3),
      v3(-3.5, 24 - 2 * w, -8), v3(3.5, 24 - 2 * w, -8),
      v3(-2.5, 5, -40), v3(2.5, 5, -40), v3(-2.5, 1, -44), v3(2.5, 1, -44),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 7) {
    const dy = 5 * w;
    const swoop = Math.max(0, Math.sin(p * Math.PI * 2));
    return floorBase(
      v3(0, 19 - 6.5 * w, 0), v3(0, 22 - dy, 22 + 9 * swoop), v3(0, 24 - 6 * w + 3 * swoop, 33 + 13 * swoop),
      v3(-6.5, 23.5 - dy, 23 + 9 * swoop), v3(6.5, 23.5 - dy, 23 + 9 * swoop),
      v3(-7.5, 3, 34), v3(7.5, 3, 34), ep, epo,
      v3(-3.5, 18.5 - 6 * w, -2), v3(3.5, 18.5 - 6 * w, -2),
      v3(-2.5, 4, -43), v3(2.5, 4, -43), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 8) {
    const dy = 5.3 + 0.22 * Math.sin(p * Math.PI * 12);
    return floorBase(
      v3(0, 20 - 5 * w, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - dy, 35.5),
      v3(-6.5, 24.5 - dy, 25), v3(6.5, 24.5 - dy, 25),
      v3(-7.5, 3, 34), v3(7.5, 3, 34), ep, epo,
      v3(-3.5, 19 - 5 * w, 0), v3(3.5, 19 - 5 * w, 0),
      v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 9) {
    const dy = 6.5 * w;
    return floorBase(
      v3(0, 20 - 5 * w, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - 7 * w, 35.5),
      v3(-6.5, 24.5 - 6.5 * w, 25), v3(6.5, 24.5 - 6.5 * w, 25),
      v3(-12.5, 3, 34), v3(3, 3, 34),
      v3(-1, -0.12, -0.1), v3(1.6, -0.1, 0.25),
      v3(-3.5, 19 - 5 * w, 0), v3(3.5, 19 - 5 * w, 0),
      v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 10) {
    const lift = Math.pow(Math.max(0, Math.sin(p * Math.PI * 2)), 3);
    const dy = 5 * w;
    const ly = 3.5 * lift;
    return floorBase(
      v3(0, 20 - 5 * w + ly, 0), v3(0, 23 - dy + ly, 24), v3(0, 24.5 - dy + ly, 35.5),
      v3(-6.5, 24.5 - dy + ly, 25), v3(6.5, 24.5 - dy + ly, 25),
      v3(-7.5, 3 + 10 * lift, 34 + 2 * lift), v3(7.5, 3 + 10 * lift, 34 + 2 * lift), ep, epo,
      v3(-3.5, 19 - 5 * w + ly, 0), v3(3.5, 19 - 5 * w + ly, 0),
      v3(-2.5, 5 + 2 * lift, -42), v3(2.5, 5 + 2 * lift, -42), v3(-2.5, 1 + 1.5 * lift, -47), v3(2.5, 1 + 1.5 * lift, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  if (k === 11) {
    const pw = p < 0.6 ? (p / 0.6) * 0.46 : p < 0.8 ? 0.46 + ((p - 0.6) / 0.2) * 0.04 : 0.5 + ((p - 0.8) / 0.2) * 0.5;
    const wt = wave(pw);
    const dy = 6.5 * wt;
    return floorBase(
      v3(0, 20 - 5 * wt, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - dy, 35.5),
      v3(-6.5, 24.5 - dy, 25), v3(6.5, 24.5 - dy, 25),
      v3(-7.5, 3, 34), v3(7.5, 3, 34), ep, epo,
      v3(-3.5, 19 - 5 * wt, 0), v3(3.5, 19 - 5 * wt, 0),
      v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
      v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  }
  const av = v % 3;
  const hx = [7.5, 10.5, 2.5][av];
  const dy = 6 * w;
  const ePole: V3 = av === 2 ? v3(-0.9, -0.1, -0.35) : v3(-1, -0.15, -0.25);
  return floorBase(
    v3(0, 20 - 5 * w, 0), v3(0, 23 - dy, 24), v3(0, 24.5 - dy, 35.5),
    v3(-6.5, 24.5 - dy, 25), v3(6.5, 24.5 - dy, 25),
    v3(-hx, 3, 34), v3(hx, 3, 34),
    ePole, mul3(ePole, -1) as V3,
    v3(-3.5, 19 - 5 * w, 0), v3(3.5, 19 - 5 * w, 0),
    v3(-2.5, 5, -42), v3(2.5, 5, -42), v3(-2.5, 1, -47), v3(2.5, 1, -47),
    v3(0, -0.6, 0.8), v3(0, -0.6, 0.8),
  );
}
function genPlank(p: number, v: number): Joints {
  const av = v % 4;
  const climber = av === 0;
  const br = av === 2 ? Math.sin(p * Math.PI * 2) * 1.4 : climber ? 0 : Math.sin(p * Math.PI * 2) * 1.2;
  const cL = (1 - Math.cos(p * Math.PI * 2)) / 2;
  const cR = (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2;
  const fl = Math.sin(p * Math.PI * 4);
  const lr = Math.max(0, Math.sin(p * Math.PI * 2));
  return floorBase(
    v3(0, 14 + br, 0), v3(0, 16 + br, 24), v3(0, 17.5 + br, 35.5),
    v3(-6.5, 17.5 + br, 25), v3(6.5, 17.5 + br, 25),
    v3(-6.5, 3.5, 37), v3(6.5, 3.5, 37),
    v3(-0.2, -1, 0.1), v3(0.2, -1, 0.1),
    v3(-3.5, 13 + br, 0), v3(3.5, 13 + br, 0),
    climber ? v3(-2.5, 5 + 10 * cL, -44 + 36 * cL) : v3(-2.5, av === 3 ? 4 + 22 * lr : 4 + 4.5 * fl, -44),
    climber ? v3(2.5, 5 + 10 * cR, -44 + 36 * cR) : v3(2.5, av === 3 ? 4 + 22 * lr : 4 - 4.5 * fl, -44),
    v3(-2.5, 1, -49), v3(2.5, 1, -49),
    v3(0, -1, 0.4), v3(0, -1, 0.4),
  );
}
function genBridge(p: number, v: number): Joints {
  const w = wave(p);
  const av = v % 3;
  const pel = v3(0, 6 + 13 * w, -23);
  const hiL = v3(-4, pel[1] - 1.5, -23.5);
  const hiR = v3(4, pel[1] - 1.5, -23.5);
  const single = av === 1;
  const anL = v3(-6.5, 4, -6);
  const knL = ik(hiL, anL, THIGH, SHIN, v3(0, 1, 0.1));
  const anR = single ? v3(4, 2.5, -34) : v3(6.5, 4, -6);
  const knR = single ? ik(hiR, anR, THIGH, SHIN, v3(0, 0.2, 1)) : ik(hiR, anR, THIGH, SHIN, v3(0, 1, 0.1));
  const toR = single ? v3(4, 1.5, -42) : v3(6.5, 1.5, 1);
  const haY = av === 2 ? 2 : 2;
  const haL = av === 2 ? v3(-6.5, haY + 1, 16) : v3(-7.5, haY, -18);
  const haR = av === 2 ? v3(6.5, haY + 1, 16) : v3(7.5, haY, -18);
  const eP = av === 2 ? v3(-0.5, -0.6, 0.5) : v3(-0.4, -1, 0);
  return floorBase(
    pel, v3(0, 5.5, 0), v3(0, 3.5, 10.5),
    v3(-6, 5, 1), v3(6, 5, 1),
    haL, haR, eP, mul3(eP, -1) as V3,
    hiL, hiR, anL, anR, v3(-6.5, 1.5, 1), toR,
    v3(0, 1, 0.1), v3(0, 1, 0.1),
  );
}
function genPress(p: number, v: number): Joints {
  const av = v % 3;
  const alt = av === 1;
  const cL = alt ? (1 - Math.cos(p * Math.PI * 2)) / 2 : wave(p);
  const cR = alt ? (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2 : wave(p);
  const pel = v3(0, 45 - 1.5 * cL, 1.5 * cL);
  const lean = -3 * D2R * cL;
  const che = chestOf(pel, lean);
  const wide = av === 2;
  const hx = wide ? 7.5 : 5.5;
  const footX = wide ? 7 : 5;
  const haL = v3(-hx, che[1] + 2 + 23 * cL, 3 - 4 * cL);
  const haR = v3(hx, che[1] + 2 + 23 * cR, 3 - 4 * cR);
  return buildBase({
    pel, lean, feet: [v3(-footX, 4, 0), v3(footX, 4, 0)], toes: [v3(-footX, 1.5, 8), v3(footX, 1.5, 8)],
    haL, haR,
    epL: mix3(v3(-0.6, -0.5, 0.4), v3(-0.5, 0.5, -0.3), cL),
    epR: mix3(v3(0.6, -0.5, 0.4), v3(0.5, 0.5, -0.3), cR),
    tilt: -0.15,
  });
}
function genRow(p: number, v: number): Joints {
  const av = v % 3;
  const alt = av === 1;
  const cL = alt ? (1 - Math.cos(p * Math.PI * 2)) / 2 : wave(p);
  const cR = alt ? (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2 : wave(p);
  const pel = v3(0, 44.5 - 6 * cL, -4 - 3 * cL);
  const lean = (26 + (av === 2 ? 4 : 10) * cL) * D2R;
  const che = chestOf(pel, lean);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  const wide = av === 2;
  const haL = mix3(v3(shL[0] - (wide ? 2.5 : 1.2), shL[1] - 19.5, shL[2] + 2.5), v3(shL[0] + (wide ? -3.5 : 1.5), che[1] + 1, shL[2] - 3.5), cL);
  const haR = mix3(v3(shR[0] + (wide ? 2.5 : 1.2), shR[1] - 19.5, shR[2] + 2.5), v3(shR[0] + (wide ? 3.5 : -1.5), che[1] + 1, shR[2] - 3.5), cR);
  return buildBase({
    pel, lean, feet: [v3(-5.5, 4, -3), v3(5.5, 4, -3)], toes: [v3(-5.5, 1.5, 5.5), v3(5.5, 1.5, 5.5)],
    haL, haR,
    epL: mix3(v3(wide ? -0.9 : -0.3, -0.7, -0.6), v3(wide ? -0.9 : -0.5, 0.5, -1), cL),
    epR: mix3(v3(wide ? 0.9 : 0.3, -0.7, -0.6), v3(wide ? 0.9 : 0.5, 0.5, -1), cR),
    tilt: 0.25,
  });
}
function genLateral(p: number, v: number): Joints {
  const av = v % 3;
  const alt = av === 1;
  const cL = alt ? (1 - Math.cos(p * Math.PI * 2)) / 2 : wave(p);
  const cR = alt ? (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2 : wave(p);
  const sway = av === 2 ? Math.sin(p * Math.PI * 2) * 3 : 0;
  const pel = v3(sway, 45 - 1.5 * cL, 0);
  const che = chestOf(pel, 0, sway * 0.5);
  const rxL = 5.5 + 16.5 * cL, rxR = 5.5 + 16.5 * cR;
  return buildBase({
    pel, lean: 0, feet: [v3(-5, 4, 0), v3(5, 4, 0)], toes: [v3(-5, 1.5, 8), v3(5, 1.5, 8)],
    haL: v3(-rxL + sway, che[1] - 20 + 22.5 * cL, 0.5), haR: v3(rxR + sway, che[1] - 20 + 22.5 * cR, 0.5),
    epL: mix3(v3(-0.8, -0.4, 0.2), v3(-1, 0.15, 0), cL),
    epR: mix3(v3(0.8, -0.4, 0.2), v3(1, 0.15, 0), cR),
  });
}
function genCurl(p: number, v: number): Joints {
  const av = v % 3;
  const alt = av === 1;
  const cL = alt ? (1 - Math.cos(p * Math.PI * 2)) / 2 : wave(p);
  const cR = alt ? (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2 : wave(p);
  const pel = v3(0, 45 - cL, -1.2 * cL);
  const lean = -2 * D2R * cL;
  const che = chestOf(pel, lean);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  const hammer = av === 2;
  const ex = hammer ? 0.8 : 1.6, ez = hammer ? 0.2 : 0.6, hx = hammer ? 0.2 : 0.4;
  const elL = add3(shL, [-ex, -10.8, ez]), elR = add3(shR, [ex, -10.8, ez]);
  const thL = (14 + 122 * cL) * D2R, thR = (14 + 122 * cR) * D2R;
  const haL = add3(elL, [-hx, -Math.cos(thL) * FOREARM, Math.sin(thL) * FOREARM]);
  const haR = add3(elR, [hx, -Math.cos(thR) * FOREARM, Math.sin(thR) * FOREARM]);
  const hiL = add3(pel, [-4.5, -2, 0]), hiR = add3(pel, [4.5, -2, 0]);
  const [nec, hed] = headChain(che, lean);
  return {
    pel, che, nec, hed, shL, elL, haL, shR, elR, haR,
    hiL, knL: ik(hiL, v3(-5, 4, 0), THIGH, SHIN, v3(0, 0, 1)), anL: v3(-5, 4, 0), toL: v3(-5, 1.5, 8),
    hiR, knR: ik(hiR, v3(5, 4, 0), THIGH, SHIN, v3(0, 0, 1)), anR: v3(5, 4, 0), toR: v3(5, 1.5, 8),
  };
}
function genStretch(p: number, v: number): Joints {
  const av = v % 4;
  if (av === 0) {
    const s = Math.sin(p * Math.PI * 2);
    const pel = v3(0, 44.5, 0);
    const che = chestOf(pel, 0, s * 6.5);
    return buildBase({
      pel, lean: 0, feet: [v3(-5, 4, 0), v3(5, 4, 0)], toes: [v3(-5, 1.5, 8), v3(5, 1.5, 8)],
      haL: v3(che[0] + s * 3 - 2.5, che[1] + 21, 1), haR: v3(che[0] + s * 3 + 2.5, che[1] + 21, 1),
      epL: v3(-0.8, 0.4, 0), epR: v3(0.8, 0.4, 0), tilt: s * 0.35,
    });
  }
  if (av === 1 || av === 3) {
    const w = av === 3 ? Math.pow(wave(p), 1.4) : wave(p);
    const pel = v3(0, 44.5 - 6 * w, -7 * w);
    const lean = 58 * D2R * (0.25 + 0.75 * w);
    const che = chestOf(pel, lean);
    return buildBase({
      pel, lean, feet: [v3(-5, 4, -2), v3(5, 4, -2)], toes: [v3(-5, 1.5, 6.5), v3(5, 1.5, 6.5)],
      haL: v3(-2.5, Math.max(av === 3 ? 9 : 14, che[1] - 34), Math.min(14, che[2] + 14)),
      haR: v3(2.5, Math.max(av === 3 ? 9 : 14, che[1] - 34), Math.min(14, che[2] + 14)),
      epL: v3(-0.3, -0.6, 0.6), epR: v3(0.3, -0.6, 0.6), tilt: 0.35,
    });
  }
  const w = wave(p);
  const pel = v3(0, 44.5 + 1.5 * w, 0);
  const che = chestOf(pel, 0);
  return buildBase({
    pel, lean: 0, feet: [v3(-5, 4, 0), v3(5, 4, 0)], toes: [v3(-5, 1.5, 8), v3(5, 1.5, 8)],
    haL: v3(-3, che[1] + 20 + 4 * w, 1), haR: v3(3, che[1] + 20 + 4 * w, 1),
    epL: v3(-0.6, 0.4, 0), epR: v3(0.6, 0.4, 0),
  });
}
function genCalf(p: number, v: number): Joints {
  const av = v % 3;
  const w = wave(p);
  const single = av === 1;
  const side = v % 2 === 0 ? 1 : -1;
  const pel = v3(0, 44.5 + 5.5 * w - (single ? 2.5 : 0), 0);
  const che = chestOf(pel, 0);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  const raise = 4 + 8.5 * w;
  const anL = single
    ? (side === 1 ? v3(-4.5, raise, -1) : v3(-4.5, 10 + 3 * w, 2))
    : v3(-4.5, raise, -1);
  const anR = single
    ? (side === 1 ? v3(4.5, 10 + 3 * w, 2) : v3(4.5, raise, -1))
    : v3(4.5, raise, -1);
  const toL = single && side !== 1 ? v3(-4.5, 7 + 2.5 * w, 9) : v3(-4.5, 1.5, 7);
  const toR = single && side === 1 ? v3(4.5, 7 + 2.5 * w, 9) : v3(4.5, 1.5, 7);
  return buildBase({
    pel, lean: 0,
    feet: [anL, anR], toes: [toL, toR],
    haL: v3(shL[0] - 0.8, shL[1] - 20, shL[2] + 0.5), haR: v3(shR[0] + 0.8, shR[1] - 20, shR[2] + 0.5),
    epL: v3(-0.3, -0.4, -0.7), epR: v3(0.3, -0.4, -0.7),
    kpL: single && side !== 1 ? v3(0, 0, 1) : v3(0, 0, 1),
    kpR: single && side === 1 ? v3(0, 0, 1) : v3(0, 0, 1),
  });
}
function genJack(p: number, v: number): Joints {
  const av = v % 4;
  if (av === 0) {
    const w = wave(p);
    const hop = Math.max(0, Math.sin(p * Math.PI * 2)) * 4;
    const pel = v3(0, 44.5 + hop, 0);
    const che = chestOf(pel, 0);
    const spread = 4 + 11 * w;
    const rx = 5.5 + 14 * w, ry = che[1] + 1.5 + 20.5 * w;
    return buildBase({
      pel, lean: 0,
      feet: [v3(-spread, 4, 0), v3(spread, 4, 0)], toes: [v3(-spread, 1.5, 7), v3(spread, 1.5, 7)],
      haL: v3(-rx, ry, 0.5), haR: v3(rx, ry, 0.5),
      epL: v3(-1, 0.25, 0), epR: v3(1, 0.25, 0), kpL: v3(-0.2, 0, 1), kpR: v3(0.2, 0, 1),
    });
  }
  if (av === 1) {
    const cL = (1 - Math.cos(p * Math.PI * 2)) / 2;
    const cR = (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2;
    const bob = Math.sin(p * Math.PI * 4) * 1.5;
    const pel = v3(0, 45 + bob, 0);
    const che = chestOf(pel, 0);
    return buildBase({
      pel, lean: 0,
      feet: [v3(-3, 4 + 24 * cL, 3 + 9 * cL), v3(3, 4 + 24 * cR, 3 + 9 * cR)],
      toes: [v3(-3, 1.5 + 24 * cL, 10 + 9 * cL), v3(3, 1.5 + 24 * cR, 10 + 9 * cR)],
      haL: v3(-4, che[1] - 2 + 9 * cR, 7 + 4 * cR), haR: v3(4, che[1] - 2 + 9 * cL, 7 + 4 * cL),
      epL: v3(-0.7, 0.2, 0.4), epR: v3(0.7, 0.2, 0.4),
      kpL: v3(0, 1, 0.6), kpR: v3(0, 1, 0.6),
    });
  }
  if (av === 2) {
    const c = Math.pow(Math.sin(p * Math.PI), 2);
    const j = Math.max(0, Math.sin(p * Math.PI * 2));
    const pel = v3(0, 44 - 8 * c + 5 * j * j, 0);
    const lean = 14 * D2R * c;
    const che = chestOf(pel, lean);
    const spread = 4.5 + 7 * c;
    const fy = 4 + 9 * j * j;
    return buildBase({
      pel, lean,
      feet: [v3(-spread, fy, 0), v3(spread, fy, 0)], toes: [v3(-spread, fy - 2.5, 7), v3(spread, fy - 2.5, 7)],
      haL: v3(-5, che[1] - 16 + 34 * c, 2), haR: v3(5, che[1] - 16 + 34 * c, 2),
      epL: v3(-0.5, -0.4, 0.5), epR: v3(0.5, -0.4, 0.5),
      kpL: v3(0, 0, 1), kpR: v3(0, 0, 1),
    });
  }
  const s = Math.sin(p * Math.PI * 2);
  const pel = v3(s * 5, 44.5 - 2.5 * Math.abs(s), 0);
  const che = chestOf(pel, 0, s * 2);
  const legX = 6 * (0.55 + 0.45 * s);
  return buildBase({
    pel, lean: 0,
    feet: [v3(s * 5 - legX, 4, 0), v3(s * 5 + legX, 4, 0)],
    toes: [v3(s * 5 - legX, 1.5, 7), v3(s * 5 + legX, 1.5, 7)],
    haL: v3(-4 + s * 4, che[1] - 8, 6), haR: v3(4 + s * 4, che[1] - 8, 6),
    epL: v3(-0.7, -0.3, 0.4), epR: v3(0.7, -0.3, 0.4),
  });
}

function genBurpee(p: number, v: number): Joints {
  const ramp = (a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  const down = ramp(0, 0.28) * (1 - ramp(0.5, 0.62));
  const m = ramp(0.36, 0.46) * (1 - ramp(0.62, 0.74));
  const hop = p > 0.8 ? Math.sin(((p - 0.8) / 0.2) * Math.PI) : 0;
  const pel = v3(0, 45 - 28 * down, 8 * down);
  const lean = 40 * D2R * down;
  const che = chestOf(pel, lean);
  const crouch = buildBase({
    pel, lean,
    feet: [v3(-5.5, 4, 2), v3(5.5, 4, 2)], toes: [v3(-5.5, 1.5, 9), v3(5.5, 1.5, 9)],
    haL: v3(-7, Math.max(4.5, pel[1] + 2), 6 + 14 * down), haR: v3(7, Math.max(4.5, pel[1] + 2), 6 + 14 * down),
    epL: v3(-0.4, -0.8, 0.3), epR: v3(0.4, -0.8, 0.3), kpL: v3(0, 0, 1), kpR: v3(0, 0, 1), tilt: 0.2 * down,
  });
  const br = 0.6 * Math.sin(p * Math.PI * 2);
  const flat = floorBase(
    v3(0, 13 + br, 0), v3(0, 16 + br, 24), v3(0, 18 + br, 35),
    v3(-6.5, 17 + br, 25), v3(6.5, 17 + br, 25),
    v3(-7.5, 3, 34), v3(7.5, 3, 34), v3(-1, -0.2, -0.2), v3(1, -0.2, -0.2),
    v3(-3.5, 12 + br, 0), v3(3.5, 12 + br, 0),
    v3(-3, 5, -44), v3(3, 5, -44), v3(-3, 1.5, -49), v3(3, 1.5, -49),
    v3(0, -0.6, 0.8), v3(0, -0.6, 0.8));
  const out: Joints = {};
  for (const key of Object.keys(crouch)) out[key] = mix3(crouch[key], flat[key], m);
  const hy = 7 * hop * (1 - m);
  if (hy > 0) for (const key of Object.keys(out)) out[key] = add3(out[key], v3(0, hy, 0));
  return out;
}

/* ---- calisthenics generators (bar at world y = 94) ---- */
function genPullup(p: number, v: number): Joints {
  const k = v - 112;
  let w = wave(p);
  if (k === 5) w = p < 0.08 ? 1 : p < 0.88 ? 1 - (p - 0.08) / 0.8 : 0;
  else if (k === 6) w = 0.04 + 0.03 * Math.sin(p * Math.PI * 10);
  else if (k === 15) w = 0.08 + 0.16 * wave(p);
  else if (k === 16) w = wave((p + 0.3) % 1);
  else if (k === 24) w = 0.95 + 0.025 * Math.sin(p * Math.PI * 12);
  else if (k === 25) w = Math.pow(Math.max(0, Math.sin(p * Math.PI * 2)), 0.6);
  let dx = 0, gx = [9, 4.5, 12, 1.5, 0, 9, 9, 9, 9, 9, 13][k] ?? 9, gzL = 0, gzR = 0;
  if (k === 4) { gzL = 4.5; gzR = -4.5; }
  if (k === 10 || k === 14) dx = (k === 14 ? 3.4 : 2.5) * w;
  if (k === 9) gx = 12;
  const pel = v3(dx, 46 + (k === 19 ? 22 : 14) * w, -1 - 2 * w);
  if (k === 16) { pel[2] += 5.5 * Math.sin(p * Math.PI * 2); }
  const che = chestOf(pel, 3 * D2R);
  const haL = k === 4 ? v3(dx, 94, gzL) : v3(-gx + dx * (k === 10 || k === 14 ? 0.6 : 0), 94, gzL);
  const haR = k === 4 ? v3(dx, 94, gzR) : v3((k === 10 || k === 14 ? 3 : gx) + dx, 94, gzR);
  const sit = k === 17;
  return floorBase(
    pel, che, v3(che[0], che[1] + 11.5, che[2] + 1.5),
    add3(che, [-8.0, 2.8, 0]), add3(che, [8.0, 2.8, 0]),
    haL, haR, v3(-0.9, 0.1, -0.4), v3(0.9, 0.1, -0.4),
    add3(pel, [-4.5, -2, 0]), add3(pel, [4.5, -2, 0]),
    sit ? v3(dx - 4, 36 + 14 * w, -22) : v3(dx - 4, 26 + 6 * w, -4 - 5 * w),
    sit ? v3(dx + 4, 36 + 14 * w, -22) : v3(dx + 4, 26 + 6 * w, -4 - 5 * w),
    sit ? v3(dx - 4, 33.5 + 14 * w, -30) : v3(dx - 4, 23.5 + 6 * w, 0.5),
    sit ? v3(dx + 4, 33.5 + 14 * w, -30) : v3(dx + 4, 23.5 + 6 * w, 0.5),
    sit ? v3(0, 1, -0.05) : v3(0, -0.6, -1), sit ? v3(0, 1, -0.05) : v3(0, -0.6, -1),
  );
}
function genHangRaise(p: number, v: number): Joints {
  const k = v - 119;
  const c = Math.pow(wave(p), 1.1);
  const w = 0.06 + 0.03 * Math.sin(p * Math.PI * 2 * 4);
  const pel = v3(0, 46 + 14 * w, -2);
  const che = chestOf(pel, 3 * D2R);
  let anL: V3, anR: V3, kp: V3;
  if (k === 0) {
    const ky = 44 + 22 * c;
    anL = v3(-4, ky - 18, 3 + 5 * c + 4);
    anR = v3(4, ky - 18, 3 + 5 * c + 4);
    kp = v3(0, 0.5, 1);
  } else if (k === 1) {
    const ay = 26 + 46 * c;
    anL = v3(-4, ay, 0);
    anR = v3(4, ay, 0);
    kp = v3(0, 0.45, 0.9);
  } else if (k === 2) {
    const ay = 26 + 64 * c;
    anL = v3(-4, ay, 0);
    anR = v3(4, ay, 0);
    kp = v3(0, 0.45, 0.9);
  } else if (k === 15) {
    const s = Math.sin(p * Math.PI * 2);
    anL = v3(11 * s - 4, 33 + 1.5 * Math.abs(s), 2);
    anR = v3(11 * s + 4, 33 + 1.5 * Math.abs(s), 2);
    kp = v3(0, 0.5, 1);
  } else {
    const cL = (1 - Math.cos(p * Math.PI * 2)) / 2;
    const cR = (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2;
    anL = v3(-4, 26 + 30 * cL, 4 + 6 * cL);
    anR = v3(4, 26 + 30 * cR, 4 + 6 * cR);
    kp = v3(0, 0.5, 1);
  }
  return floorBase(
    pel, che, v3(che[0], che[1] + 11.5, che[2] + 1.5),
    add3(che, [-8.0, 2.8, 0]), add3(che, [8.0, 2.8, 0]),
    v3(-9, 94, 0), v3(9, 94, 0),
    v3(-0.9, 0.1, -0.4), v3(0.9, 0.1, -0.4),
    add3(pel, [-4.5, -2, 0]), add3(pel, [4.5, -2, 0]),
    anL, anR,
    v3(anL[0], anL[1] - 2.2, anL[2] + 3.5),
    v3(anR[0], anR[1] - 2.2, anR[2] + 3.5),
    kp, kp,
  );
}
function genDip(p: number, v: number): Joints {
  const k = v - 123;
  const w = wave(p);
  if (k === 1) {
    const pel = v3(0, 18 - 4 * w, -4);
    const che = chestOf(pel, 12 * D2R);
    return floorBase(
      pel, che, v3(che[0], che[1] + 11, che[2] + 1),
      add3(che, [-8.0, 2.4, 0]), add3(che, [8.0, 2.4, 0]),
      v3(-6.5, 26, 9), v3(6.5, 26, 9),
      v3(-0.5, -0.3, -0.9), v3(0.5, -0.3, -0.9),
      add3(pel, [-4.5, -2, 0]), add3(pel, [4.5, -2, 0]),
      v3(-5, 4, -20), v3(5, 4, -20), v3(-5, 1.5, -27), v3(5, 1.5, -27),
      v3(0, 0, 1), v3(0, 0, 1),
    );
  }
  const pel = v3(0, 45 - 9 * w, -1);
  const che = chestOf(pel, 3 * D2R);
  return floorBase(
    pel, che, v3(che[0], che[1] + 11.5, che[2] + 1.5),
    add3(che, [-8.0, 2.8, 0]), add3(che, [8.0, 2.8, 0]),
    v3(-9, 48, -2), v3(9, 48, -2),
    v3(-1, -0.1, -0.6), v3(1, -0.1, -0.6),
    add3(pel, [-4.5, -2, 0]), add3(pel, [4.5, -2, 0]),
    v3(-4, 21 - 5 * w, -7), v3(4, 21 - 5 * w, -7),
    v3(-4, 17 - 5 * w, -11), v3(4, 17 - 5 * w, -11),
    v3(0, -0.4, -1), v3(0, -0.4, -1),
  );
}
function genLSit(p: number, v: number): Joints {
  const bob = 0.7 * Math.sin(p * Math.PI * 2) * (v === 125 ? 1 : 0);
  const pel = v3(0, 6.5 + bob, 0);
  const che = chestOf(pel, 6 * D2R);
  return floorBase(
    pel, che, v3(che[0], che[1] + 11.5, che[2] + 1.5),
    add3(che, [-8.0, 2.8, 0]), add3(che, [8.0, 2.8, 0]),
    v3(-6.5, 11, 4), v3(6.5, 11, 4),
    v3(-0.3, -0.1, -1), v3(0.3, -0.1, -1),
    add3(pel, [-4.5, -2, 0]), add3(pel, [4.5, -2, 0]),
    v3(-4.5, 10 + bob, -30), v3(4.5, 10 + bob, -30),
    v3(-4.5, 9 + bob, -38), v3(4.5, 9 + bob, -38),
    v3(0, 1, -0.05), v3(0, 1, -0.05),
  );
}

/* ---- sport drills: soccer, cricket, basketball, football ---- */
function genSoccer(p: number, v: number): Joints {
  const k = v - 138;
  const w = wave(p);
  const cL = (1 - Math.cos(p * Math.PI * 2)) / 2;
  const cR = (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2;
  if (k === 0) {
    const bob = 1.2 * Math.sin(p * Math.PI * 4);
    const pel = v3(0, 44.2 + bob, 0);
    const che = chestOf(pel, 0.06);
    return buildBase({
      pel, lean: 0.06,
      feet: [v3(-3.5, 4 + 6.5 * cL, 10), v3(3.5, 4 + 6.5 * cR, 10)],
      toes: [v3(-3.5, 3 + 6.5 * cL, 17), v3(3.5, 3 + 6.5 * cR, 17)],
      haL: v3(-7, che[1] - 14, 6), haR: v3(7, che[1] - 14, 6),
      epL: v3(-0.5, -0.4, 0.4), epR: v3(0.5, -0.4, 0.4),
    });
  }
  if (k === 1) {
    const bob = 1.5 * Math.sin(p * Math.PI * 4);
    const pel = v3(0, 44 + bob, 0);
    const che = chestOf(pel, 0.08);
    return buildBase({
      pel, lean: 0.08,
      feet: [v3(-3, 4 + 7.5 * cL, 12), v3(3, 4 + 7.5 * cR, 12)],
      toes: [v3(-3, 5 + 7.5 * cL, 18), v3(3, 5 + 7.5 * cR, 18)],
      haL: v3(-6.5, che[1] - 13 + 3 * Math.sin(p * Math.PI * 4), 5),
      haR: v3(6.5, che[1] - 13 - 3 * Math.sin(p * Math.PI * 4), 5),
      epL: v3(-0.5, -0.4, 0.4), epR: v3(0.5, -0.4, 0.4),
    });
  }
  if (k === 2 || k === 3) {
    const drive = k === 3;
    const back = 1 - w;
    const pel = v3(0, 45 - 1.5 * w, -2 + 2 * w);
    const lean = 0.12 - (drive ? 0.14 : 0.05) * w;
    const che = chestOf(pel, lean);
    const hy = 4 + (drive ? 3.5 : 2.5) * Math.sin(w * Math.PI);
    const hz = -13 * back + (drive ? 19 : 15) * w;
    return buildBase({
      pel, lean,
      feet: [v3(-5, 4, 6), v3(2.5, hy, hz)],
      toes: [v3(-5, 1.5, 14), v3(2.5, hy - 2, hz + 8)],
      kpR: v3(0, 0.2, 1),
      haL: v3(-7, che[1] - 10 + 8 * back, 4 - 6 * back),
      haR: v3(7, che[1] - 8 - 6 * back, 2 + 8 * w),
      epL: v3(-0.5, -0.3, 0.5), epR: v3(0.6, -0.2, -0.4),
    });
  }
  if (k === 4) {
    const sw = Math.sin(w * Math.PI);
    const pel = v3(-2, 44.5 - w, 0);
    const che = chestOf(pel, 0.05);
    return buildBase({
      pel, lean: 0.05,
      feet: [v3(-4, 4, 2), v3(7, 13 + 3.5 * sw, 10)],
      toes: [v3(-4, 1.5, 10), v3(9, 12 + 3.5 * sw, 17)],
      kpR: v3(-0.4, 0.6, 0.6),
      haL: v3(-8, che[1] - 4, 2), haR: v3(8, che[1] - 12, 4),
      epL: v3(-0.6, -0.5, 0.3), epR: v3(0.6, -0.6, 0.3),
    });
  }
  if (k === 5) {
    const s = Math.sin(p * Math.PI * 2);
    const pel = v3(s * 5, 44, 0);
    const che = chestOf(pel, 0.07, s * 2);
    return buildBase({
      pel, lean: 0.07,
      feet: [v3(s * 5 - 6.5, 4, 2), v3(s * 5 + 6.5, 4, 2)],
      toes: [v3(s * 5 - 6.5, 1.5, 10), v3(s * 5 + 6.5, 1.5, 10)],
      haL: v3(-8 + s * 3, che[1] - 12, 5), haR: v3(8 + s * 3, che[1] - 12, 5),
      epL: v3(-0.6, -0.4, 0.3), epR: v3(0.6, -0.4, 0.3),
    });
  }
  const th = p * Math.PI * 2;
  const pel = v3(Math.sin(th) * 2.5, 44 - 1.5 * Math.max(0, Math.sin(th)), 0);
  const che = chestOf(pel, 0.07);
  const anR = v3(8.5 * Math.sin(th), 4 + 4.5 * Math.max(0, Math.sin(th)), 11 - 6 * Math.cos(th));
  return buildBase({
    pel, lean: 0.07,
    feet: [v3(-5, 4, 4), anR],
    toes: [v3(-5, 1.5, 12), v3(anR[0], anR[1] - 2, anR[2] + 7)],
    kpR: v3(0, 0.1, 1),
    haL: v3(-7.5, che[1] - 12, 5), haR: v3(7.5, che[1] - 12, 5),
    epL: v3(-0.6, -0.4, 0.3), epR: v3(0.6, -0.4, 0.3),
  });
}
function genCricket(p: number, v: number): Joints {
  const k = v - 145;
  const w = wave(p);
  if (k === 0) {
    const bob = Math.sin(p * Math.PI * 2) * 1.2;
    const pel = v3(0, 43.5 + bob, 0);
    const che = chestOf(pel, 0.12);
    return buildBase({
      pel, lean: 0.12,
      feet: [v3(-4.5, 4, 3), v3(5, 4, -1)],
      toes: [v3(-4.5, 1.5, 11), v3(5, 1.5, 7)],
      haL: v3(-2.5, che[1] - 19 + bob, 8), haR: v3(2.5, che[1] - 17 + bob, 9),
      epL: v3(-0.7, -0.5, 0.3), epR: v3(0.7, -0.5, 0.3),
      tilt: 0.1,
    });
  }
  if (k === 1) {
    const pel = v3(0, 43.8 - 2 * w, 0);
    const che = chestOf(pel, 0.14 - 0.06 * w);
    const hx = 3.5 - 1.5 * w, hy = che[1] - 20 + 14 * w, hz = -6 + 23 * w;
    return buildBase({
      pel, lean: 0.14 - 0.06 * w,
      feet: [v3(-4.5, 4, 3), v3(5, 4, -1)],
      toes: [v3(-4.5, 1.5, 11), v3(5, 1.5, 7)],
      haL: v3(hx - 1.8, hy, hz), haR: v3(hx + 1.8, hy + 0.5, hz),
      epL: v3(-0.7, -0.5, 0.2), epR: v3(0.7, -0.5, 0.2),
      tilt: 0.1,
    });
  }
  if (k === 2) {
    const pel = v3(0, 43.5 - 2 * w, 0);
    const che = chestOf(pel, 0.13, -4 * D2R + 10 * D2R * w);
    const hx = -4 + 12 * w, hy = che[1] - 2 - 6 * w, hz = -9 + 17 * w;
    return buildBase({
      pel, lean: 0.13,
      feet: [v3(-4.5, 4, 3), v3(5, 4, -1)],
      toes: [v3(-4.5, 1.5, 11), v3(5, 1.5, 7)],
      haL: v3(hx - 1.8, hy + 1, hz), haR: v3(hx + 1.8, hy, hz),
      epL: v3(-0.7, -0.4, 0.1), epR: v3(0.7, -0.4, 0.1),
      tilt: 0.12,
    });
  }
  const rot = p * Math.PI * 2;
  const pel = v3(0, 44.5, -2 + 2 * Math.sin(rot));
  const lean = 0.14 + 0.12 * Math.sin(rot + Math.PI / 2);
  const che = chestOf(pel, lean);
  const shL = add3(che, [-8.0, 2.8, 0]), shR = add3(che, [8.0, 2.8, 0]);
  return buildBase({
    pel, lean,
    feet: [v3(-3.5, 4, 9), v3(5, 4, -7)],
    toes: [v3(-3.5, 1.5, 17), v3(5, 1.5, -15)],
    haR: v3(6, shR[1] - 23 * Math.cos(rot), 23 * Math.sin(rot)),
    haL: v3(-5, che[1] - 14 - 4 * Math.sin(rot), 8 - 10 * Math.sin(rot)),
    epR: v3(0.4, -0.2, 0.6), epL: v3(-0.6, -0.3, 0.4),
    tilt: 0.1,
  });
}
function genBasket(p: number, v: number): Joints {
  const k = v - 149;
  const cL = (1 - Math.cos(p * Math.PI * 2)) / 2;
  const cR = (1 - Math.cos((p + 0.5) * Math.PI * 2)) / 2;
  if (k === 0) {
    const dip = Math.max(0, Math.sin(p * Math.PI * 2));
    const hop = 3.5 * dip * dip;
    const pel = v3(0, 44.5 - 8 * dip + hop, 0);
    const che = chestOf(pel, -0.08 * dip);
    const fy = 4 + hop;
    return buildBase({
      pel, lean: -0.08 * dip,
      feet: [v3(-4.5, fy, 0), v3(4.5, fy, 0)], toes: [v3(-4.5, fy - 2.5, 8), v3(4.5, fy - 2.5, 8)],
      haL: v3(-3.5, che[1] - 10 + 30 * dip, 2), haR: v3(3.5, che[1] - 10 + 30 * dip, 2),
      epL: mix3(v3(-0.6, -0.6, 0.3), v3(-0.4, 0.6, -0.3), dip),
      epR: mix3(v3(0.6, -0.6, 0.3), v3(0.4, 0.6, -0.3), dip),
    });
  }
  if (k === 1) {
    const pel = v3(0, 42 - 1.5 * Math.max(cL, cR), 0);
    const che = chestOf(pel, 0.14);
    return buildBase({
      pel, lean: 0.14,
      feet: [v3(-5.5, 4, 1), v3(5.5, 4, 1)], toes: [v3(-5.5, 1.5, 9), v3(5.5, 1.5, 9)],
      haL: v3(-6 + 11 * cL, che[1] - 26, 4), haR: v3(6 - 11 * cR, che[1] - 26, 4),
      epL: v3(-0.6, -0.7, 0.3), epR: v3(0.6, -0.7, 0.3),
    });
  }
  if (k === 2) {
    const lift = wave(p);
    const hop = 4 * lift;
    const pel = v3(0, 44.5 - 3 * (1 - lift) + hop, 0);
    const che = chestOf(pel, -0.1 * lift);
    return buildBase({
      pel, lean: -0.1 * lift,
      feet: [v3(-4.5, 4 + 2 * lift, -2), v3(3, 4 + 22 * lift, 6)],
      toes: [v3(-4.5, 1.5 + 2 * lift, 6), v3(3, 2 + 22 * lift, 13)],
      kpR: v3(0, 1, 0.4),
      haL: v3(-6, che[1] - 8 - 4 * lift, 8), haR: v3(5, che[1] - 4 + 20 * lift, 4),
      epL: v3(-0.6, -0.5, 0.4), epR: mix3(v3(0.6, -0.6, 0.3), v3(0.4, 0.7, -0.3), lift),
    });
  }
  const s = Math.sin(p * Math.PI * 2);
  const pel = v3(s * 6, 41.5, 0);
  const che = chestOf(pel, 0.16, s * 2);
  return buildBase({
    pel, lean: 0.16,
    feet: [v3(s * 6 - 6.5, 4, 1), v3(s * 6 + 6.5, 4, 1)],
    toes: [v3(s * 6 - 6.5, 1.5, 9), v3(s * 6 + 6.5, 1.5, 9)],
    haL: v3(-11 + s * 2, che[1] - 6, 2), haR: v3(11 + s * 2, che[1] - 6, 2),
    epL: v3(-0.9, -0.2, 0.1), epR: v3(0.9, -0.2, 0.1),
  });
}
function genFoot(p: number, v: number): Joints {
  const k = v - 153;
  const w = wave(p);
  if (k === 0) {
    const pel = v3(0, 44.5, -3 * w);
    const che = chestOf(pel, 0.05, -3 * D2R * (1 - w) + 2 * D2R * w);
    const shR = add3(che, [8, 2.8, 0]);
    return buildBase({
      pel, lean: 0.05,
      feet: [v3(-5, 4, 1), v3(5, 4, -2)], toes: [v3(-5, 1.5, 9), v3(5, 1.5, 6)],
      haR: mix3(v3(4, shR[1] + 2, -9), v3(6, shR[1] + 4, 16), w),
      haL: mix3(v3(-2, che[1] - 2, -8), v3(-9, che[1] - 6, 8), w),
      epR: mix3(v3(0.6, -0.6, -0.5), v3(0.4, 0.5, 0.6), w),
      epL: v3(-0.6, -0.4, 0.3),
      tilt: -0.1 + 0.15 * w,
    });
  }
  if (k === 1) {
    const settle = 1.2 * wave(p);
    const pel = v3(0, 24 - settle, -2);
    const che = chestOf(pel, 1.25);
    return buildBase({
      pel, lean: 1.25,
      feet: [v3(-4.5, 4, -8), v3(4.5, 4, 12)],
      toes: [v3(-4.5, 1.5, -1), v3(4.5, 1.5, 20)],
      haR: v3(5.5, 10 + settle, 21), haL: v3(-3, 20, 12),
      epR: v3(0.5, -0.8, 0.2), epL: v3(-0.4, -0.6, 0.5),
      tilt: 0.25,
    });
  }
  const reach = p < 0.55 ? p / 0.55 : 1;
  const tuck = p < 0.55 ? 0 : (p - 0.55) / 0.45;
  const pel = v3(0, 44.5 - 2 * reach, 0);
  const che = chestOf(pel, 0.04 - 0.05 * reach);
  const bL = mix3(v3(-6, che[1] - 16, 4), v3(-3.5, che[1] + 20, 12), reach);
  const bR = mix3(v3(6, che[1] - 16, 4), v3(3.5, che[1] + 20, 12), reach);
  return buildBase({
    pel, lean: 0.04 - 0.05 * reach,
    feet: [v3(-5, 4, 1), v3(5, 4, 1)], toes: [v3(-5, 1.5, 9), v3(5, 1.5, 9)],
    haL: mix3(bL, v3(-4, che[1] - 6, 9), tuck),
    haR: mix3(bR, v3(4, che[1] - 6, 9), tuck),
    epL: mix3(v3(-0.6, -0.5, 0.3), v3(-0.5, 0.5, -0.2), reach),
    epR: mix3(v3(0.6, -0.5, 0.3), v3(0.5, 0.5, -0.2), reach),
  });
}

const flyT = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 2);
function sportBall(p: number, id: number, j: Joints): [V3, number] | null {
  if (id < 138 || id > 155 || id === 145 || id === 154) return null;
  const k = id - 138;
  if (k <= 6) {
    if (k === 0) { const x = 3.5 * Math.cos(p * Math.PI * 2); return [v3(x, 3.5, 10), -x * 55]; }
    if (k === 1) { const b = Math.max(0, Math.sin(p * Math.PI * 4)); return [v3(0.2 * Math.sin(p * Math.PI * 8), 3.5 + 2.2 * b * b * b, 17), 25 * Math.sin(p * Math.PI * 4)]; }
    if (k === 2) { if (p < 0.72) return [v3(0.5, 3.5, 14), 0]; const t = (p - 0.72) / 0.28; return [v3(0.5 - 9 * flyT(t), 3.5 + 5 * Math.sin(t * Math.PI), 14 + 20 * flyT(t)), -420 * t]; }
    if (k === 3) { if (p < 0.66) return [v3(0.5, 3.5, 15), 0]; const t = (p - 0.66) / 0.34; return [v3(0.5 + 2 * t, 3.5 + 26 * Math.sin(t * Math.PI * 0.95), 15 + 24 * flyT(t)), -560 * t]; }
    if (k === 4) return [v3(5.5, 9 + 5 * Math.sin(p * Math.PI * 2), 11.5), 360 * p];
    if (k === 5) { const s = Math.sin(p * Math.PI * 2); return [v3(s * 8.5, 3.5, 6), -s * 140]; }
    return [v3(0.4 * Math.sin(p * Math.PI * 8), 3.5, 13), 0];
  }
  if (k <= 10) {
    if (k === 8) {
      if (p < 0.8) return [v3(3, 3.5, 20), 0];
      const t = (p - 0.8) / 0.2; return [v3(3 + 3 * t, 3.5 + 9 * Math.sin(t * Math.PI), 20 + 42 * flyT(t)), 300 * t];
    }
    if (k === 9) {
      if (p < 0.78) return [v3(0, 3.5, 18), 0];
      const t = (p - 0.78) / 0.22; return [v3(-26 * flyT(t), 3.5 + 13 * Math.sin(t * Math.PI), 18 + 20 * flyT(t)), -320 * t];
    }
    const rel = 0.55;
    if (p < rel) return [j.haR, 0];
    const jr = genCricket(rel, id);
    const st = jr.haR, t = (p - rel) / (1 - rel);
    return [v3(st[0] - 10 * t, Math.max(4, st[1] - (st[1] - 5) * Math.pow(t, 1.5)), st[2] + 40 * flyT(t)), 640 * t];
  }
  if (k <= 14) {
    const rim: V3 = v3(17, 71, 17);
    if (k === 11) {
      const pR = 0.28;
      if (p < pR) return [v3((j.haL[0] + j.haR[0]) / 2, (j.haL[1] + j.haR[1]) / 2 + 3, (j.haL[2] + j.haR[2]) / 2), 0];
      const jr = genBasket(pR, id); const st = jr.haR, t = (p - pR) / (1 - pR);
      return [v3(st[0] + (rim[0] - st[0]) * t, st[1] + (rim[1] - st[1]) * t + 10 * Math.sin(t * Math.PI), st[2] + (rim[2] - st[2]) * t), 380 * t];
    }
    if (k === 12) {
      const x = -6 + 12 * cOf(p); return [v3(x, 4 + 31 * Math.pow(Math.abs(Math.cos(p * Math.PI * 2)), 1.3), 4), x * 40];
    }
    if (k === 13) {
      const pR = 0.36;
      if (p < pR) return [v3(j.haR[0] + 1, j.haR[1], j.haR[2]), 0];
      const jr = genBasket(pR, id); const st = jr.haR, t = (p - pR) / (1 - pR);
      return [v3(st[0] + (rim[0] - st[0]) * t, st[1] + (rim[1] - st[1]) * t + 8 * Math.sin(t * Math.PI), st[2] + (rim[2] - st[2]) * t), 380 * t];
    }
    const s = Math.sin(p * Math.PI * 2); return [v3(s * 6, 4 + 11 * Math.pow(Math.abs(Math.sin(p * Math.PI * 2)), 1.2), 7), s * 60];
  }
  if (k === 15) {
    const pR = 0.42;
    if (p < pR) return [v3(j.haR[0], j.haR[1], j.haR[2]), 0];
    const jr = genFoot(pR, id); const st = jr.haR, t = (p - pR) / (1 - pR);
    return [v3(st[0] + 2 * t, st[1] - 6 * t + 3 * Math.sin(t * Math.PI), st[2] + 42 * flyT(t)), 720 * t];
  }
  const catchPt: V3 = v3(0, j.che[1] + 18, 14);
  if (p < 0.55) {
    const t = p / 0.55, e = flyT(t);
    return [v3(3 + (catchPt[0] - 3) * e, 28 + (catchPt[1] - 28) * e + 6 * Math.sin(t * Math.PI), 58 + (catchPt[2] - 58) * e), -260 * t];
  }
  const t = Math.min(1, (p - 0.55) / 0.2);
  return [mix3(catchPt, v3(0, j.che[1] - 3, 10), t), -60 * t];
}
function cOf(p: number) { return (1 - Math.cos(p * Math.PI * 2)) / 2; }

const MOT: Record<string, (p: number, v: number) => Joints> = {
  squat: genSquat, lunge: genLunge, hinge: genHinge, pushup: genPush, press: genPress,
  row: genRow, lateral: genLateral, curl: genCurl, bridge: genBridge, coreH: genPlank,
  plankLow: genPlank, stretch: genStretch, calf: genCalf, jack: genJack,
  pullup: genPullup, hangR: genHangRaise, deadH: genPullup, dip: genDip, lsit: genLSit,
  burpee: genBurpee,
  soccer: genSoccer, cricket: genCricket, basket: genBasket, footb: genFoot,
};
const DUR: Record<string, number> = {
  squat: 2.0, lunge: 2.1, hinge: 2.2, pushup: 1.8, press: 1.9, row: 1.9, lateral: 1.9,
  curl: 1.5, bridge: 2.0, coreH: 2.6, plankLow: 1.1, stretch: 2.8, calf: 1.6, jack: 1.0,
  pullup: 2.4, hangR: 2.2, deadH: 3.0, dip: 2.0, lsit: 3.0, burpee: 2.6,
  soccer: 1.25, cricket: 2.4, basket: 1.5, footb: 2.2,
};
function mirrorJ(j: Joints): Joints {
  const o: Joints = {};
  for (const k of Object.keys(j)) { const p = j[k]; o[k] = [-p[0], p[1], p[2]]; }
  return o;
}

/* ---- shared animation ticker ---- */
type TickFn = (t: number, dt: number, frame: number) => void;
const TICKS = new Set<TickFn>();
let tickRaf = 0, tickLast = 0, tickFrame = 0;
function tickLoop(now: number) {
  const dt = Math.min(0.06, (now - tickLast) / 1000 || 0.016);
  tickLast = now; tickFrame++;
  TICKS.forEach((f) => f(now / 1000, dt, tickFrame));
  tickRaf = TICKS.size ? requestAnimationFrame(tickLoop) : 0;
}
function subTick(f: TickFn) {
  TICKS.add(f);
  if (!tickRaf) { tickLast = performance.now(); tickRaf = requestAnimationFrame(tickLoop); }
  return () => { TICKS.delete(f); if (!TICKS.size && tickRaf) { cancelAnimationFrame(tickRaf); tickRaf = 0; } };
}

type FC = { shirt: string; pants: string; skin: string; skinD: string; pantsD: string; hair: string };
const PALS: FC[] = [
  { shirt: "#fafaf9", pants: "#e7e5e4", skin: "#f2c29b", skinD: "#d19a6f", pantsD: "#262626", hair: "#171310" },
];

type ColKey = "shirt" | "pants" | "skin" | "shoe";
const SHADOW_RGB = [22, 17, 12];
function rgbOf(hex: string): number[] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shadeRgb(c: number[], k: number): string {
  return `rgb(${Math.round(c[0] * (1 - k) + SHADOW_RGB[0] * k)},${Math.round(c[1] * (1 - k) + SHADOW_RGB[1] * k)},${Math.round(c[2] * (1 - k) + SHADOW_RGB[2] * k)})`;
}

/* target zones per template: gold-highlighted body parts */
const TZONE: Record<string, string[]> = {
  squat: ["legs", "hips"], lunge: ["legs", "hips"], hinge: ["legs", "hips"],
  bridge: ["hips", "legs"], pushup: ["torso", "arms", "delts"], press: ["delts", "arms"],
  row: ["torso", "arms", "delts"], lateral: ["delts", "arms"], curl: ["arms", "farms"],
  coreH: ["torso"], plankLow: ["torso", "legs"], stretch: ["torso", "legs"],
  calf: ["shins"], jack: ["legs", "delts"],
  pullup: ["torso", "arms"], hangR: ["torso", "legs"], deadH: ["torso", "arms"],
  dip: ["arms", "torso", "delts"], lsit: ["torso", "legs"], burpee: ["legs", "torso", "arms"],
  soccer: ["legs", "hips"], cricket: ["arms", "torso"], basket: ["arms", "delts", "legs"],
  footb: ["arms", "delts", "torso"],
};
const HOT_RGB = [220, 38, 38];

/* equipment shown per exercise id */
const EQ: Record<number, string> = {
  92: "mat", 93: "mat", 94: "mat", 95: "mat", 96: "mat", 97: "mat",
  98: "mat", 99: "mat", 100: "mat", 101: "mat", 102: "mat", 103: "mat",
  2: "kb", 36: "kb", 33: "db", 39: "db", 40: "db",
  48: "bench", 49: "bench", 24: "bench",
  56: "db", 57: "db", 60: "db", 63: "db", 64: "db", 65: "db",
  66: "db", 67: "db", 68: "db", 73: "db",
  74: "db", 75: "db", 76: "db", 77: "db", 78: "db", 79: "db",
  112: "bar", 113: "bar", 114: "bar", 115: "bar", 116: "bar", 117: "bar", 118: "bar",
  119: "bar", 120: "bar", 121: "bar", 122: "bar",
  123: "dip", 125: "dip", 124: "bench",
  126: "bar", 127: "bar", 128: "bar", 129: "bar", 130: "bar", 131: "bar",
  136: "bar", 137: "bar",
  138: "sball", 139: "sball", 140: "sballF", 141: "sballF", 142: "sballF",
  143: "sball", 144: "sball", 145: "bat", 146: "bat", 147: "bat",
  149: "bball", 150: "bball", 151: "bballR", 153: "fball", 155: "fball",
};

/* ---- step-by-step form checker: per-template guided checks ---- */
type FStep = { en: string; bn: string; ok: (a: number, lo: number, hi: number) => boolean; hold?: number };
const defFSteps = (tpl: Template): FStep[] => tpl.hold
  ? [
    { en: "Get into the starting position", bn: "শুরুর অবস্থানে যান", ok: (a, lo) => a > lo },
    { en: "Hold the position steady", bn: "অবস্থান স্থির ধরে রাখুন", ok: (a, lo) => a > lo, hold: 4 },
    { en: "Keep breathing, keep holding", bn: "শ্বাস নিন, ধরে রাখুন", ok: (a, lo) => a > lo, hold: 4 },
  ]
  : tpl.invert
  ? [
    { en: "Set up in the start position", bn: "শুরুর অবস্থানে সেট হন", ok: (a, lo) => a < lo + 6 },
    { en: "Drive through the movement", bn: "মুভমেন্ট শেষ পর্যন্ত করুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Return with control", bn: "নিয়ন্ত্রণে ফিরে আসুন", ok: (a, lo) => a < lo + 6 },
  ]
  : [
    { en: "Start tall and braced", bn: "সোজা হয়ে শুরু করুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Move through the full range", bn: "পূর্ণ রেঞ্জে যান", ok: (a, lo) => a < lo + 4 },
    { en: "Return to the start", bn: "শুরুর অবস্থানে ফিরুন", ok: (a, _lo, hi) => a > hi - 3 },
  ];
const FSTEPS: Record<string, FStep[]> = {
  squat: [
    { en: "Stand tall, feet shoulder-width", bn: "সোজা দাঁড়ান, পা কাঁধের চওড়ায়", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Sit hips back and down to depth", bn: "নিতম্ব পেছনে নিয়ে গভীরে নামুন", ok: (a, lo) => a < lo + 4 },
    { en: "Drive through the heels, stand all the way up", bn: "গোড়ালিতে চাপ দিয়ে পুরো সোজা হোন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  lunge: [
    { en: "Stand tall, step forward", bn: "সোজা দাঁড়িয়ে পা সামনে ফেলুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Lower until both knees hit ~90°", bn: "দুই হাঁটু ~৯০° পর্যন্ত নামুন", ok: (a, lo) => a < lo + 4 },
    { en: "Push back up through the front heel", bn: "সামনের গোড়ালিতে চাপ দিয়ে উঠুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  hinge: [
    { en: "Stand tall, soft knees", bn: "সোজা দাঁড়ান, হাঁটু নরম", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Push hips back, chest slides forward", bn: "নিতম্ব পেছনে, বুক সামনে এগোক", ok: (a, lo) => a < lo + 6 },
    { en: "Squeeze the glutes, return upright", bn: "নিতম্ব চেপে সোজা হোন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  pushup: [
    { en: "Rigid plank, arms locked out", bn: "শক্ত প্ল্যাংক, হাত সোজা", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Lower until elbows hit 90°", bn: "কনুই ৯০° পর্যন্ত নামুন", ok: (a, lo) => a < lo + 3 },
    { en: "Press the floor away to lockout", bn: "মেঝে ঠেলে পুরো উপরে উঠুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  press: [
    { en: "Weight racked at shoulder height", bn: "ওজন কাঁধের উচ্চতায়", ok: (a, lo) => a < lo + 5 },
    { en: "Press up past head height", bn: "মাথার উপরে উঁচিয়ে তুলুন", ok: (a, _lo, hi) => a > hi - 25 },
    { en: "Full overhead lockout, biceps by ears", bn: "পুরো লকআউট, বাহু কানের পাশে", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  row: [
    { en: "Hinge over ~45°, back flat", bn: "প্রায় ৪৫° ঝুঁকুন, পিঠ সোজা", ok: (a, lo) => a < lo + 6 },
    { en: "Pull the elbow back and squeeze", bn: "কনুই পেছনে টেনে চেপে ধরুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Lower with control — no swinging", bn: "নিয়ন্ত্রণে নামান — ঝাঁকুনি নয়", ok: (a, lo) => a < lo + 6 },
  ],
  lateral: [
    { en: "Arms down at your sides", bn: "হাত পাশে নামিয়ে রাখুন", ok: (a, lo) => a < lo + 6 },
    { en: "Raise to shoulder height, lead with elbows", bn: "কনুই দিয়ে কাঁধের উচ্চতায় তুলুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Lower slowly — that's half the rep", bn: "ধীরে নামান — এটাই অর্ধেক রেপ", ok: (a, lo) => a < lo + 6 },
  ],
  curl: [
    { en: "Arms extended, elbows at the ribs", bn: "হাত সোজা, কনুই পাঁজরে লাগানো", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Curl up and squeeze — no swinging", bn: "উপরে তুলে চেপে ধরুন — ঝাঁকুনি নয়", ok: (a, lo) => a < lo + 4 },
    { en: "Lower slowly to full extension", bn: "ধীরে পুরো সোজা পর্যন্ত নামুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  bridge: [
    { en: "Feet flat, heels close to hips", bn: "পা শক্ত মেঝেতে, গোড়ালি কাছে", ok: (a, lo) => a < lo + 10 },
    { en: "Push through heels, hips fully open", bn: "গোড়ালিতে চাপ দিয়ে নিতম্ব খুলুন", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Hold the squeeze at the top", bn: "উপরে চেপে ধরুন", ok: (a, _lo, hi) => a > hi - 3, hold: 1 },
  ],
  coreH: [
    { en: "Elbows under shoulders, body one line", bn: "কনুই কাঁধের নিচে, শরীর সরলরেখা", ok: (a, lo) => a > lo },
    { en: "Ribs down, glutes tight — hold", bn: "পাঁজর নিচে, নিতম্ব টাইট — ধরুন", ok: (a, lo) => a > lo, hold: 5 },
    { en: "Keep breathing, never hold your breath", bn: "শ্বাস চালিয়ে যান, বন্ধ করবেন না", ok: (a, lo) => a > lo, hold: 5 },
  ],
  plankLow: [
    { en: "Low back pressed into the floor", bn: "পিঠের নিচভাগ মেঝেতে চাপ দিন", ok: (a, lo) => a > lo },
    { en: "Legs long and fully controlled", bn: "পা লম্বা ও পুরো নিয়ন্ত্রিত", ok: (a, lo) => a > lo, hold: 4 },
    { en: "No rushing — the tempo is the exercise", bn: "তাড়াহুড়ো নয় — গতিই ব্যায়াম", ok: (a, lo) => a > lo, hold: 4 },
  ],
  stretch: [
    { en: "Ease into the shape — no bouncing", bn: "আস্তে অবস্থানে যান — লাফাবেন না", ok: (a, lo) => a > lo },
    { en: "Breathe slow: 4s in, 6s out", bn: "ধীর শ্বাস: ৪ সেকেন্ড নিন, ৬ সেকেন্ড ছাড়ুন", ok: (a, lo) => a > lo, hold: 4 },
    { en: "Sink a little deeper on each exhale", bn: "প্রতি শ্বাস ছাড়ায় সামান্য গভীরে যান", ok: (a, lo) => a > lo + 10, hold: 4 },
  ],
  calf: [
    { en: "Stand tall, feet hip-width", bn: "সোজা দাঁড়ান, পা কাঁধের চওড়া", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Rise slowly all the way to the top", bn: "ধীরে সবচেয়ে ওপরে উঠুন", ok: (a, _lo, hi) => a > hi - 1, hold: 1 },
    { en: "Lower with a 2-second tempo", bn: "২ সেকেন্ড করে নামুন", ok: (a, lo) => a < lo + 5 },
  ],
  jack: [
    { en: "Feet together, arms down", bn: "পা সোজা নিচে, হাত পাশে", ok: (a, lo) => a < lo + 6 },
    { en: "Jump the feet wide, arms overhead", bn: "পা চওড়া করে লাফ, হাত মাথার ওপর", ok: (a, _lo, hi) => a > hi - 2 },
    { en: "Land soft on the mid-foot", bn: "মাঝ পায়ে নরমে নামুন", ok: (a, lo) => a < lo + 6 },
  ],
  pullup: [
    { en: "Dead hang, shoulders packed", bn: "ডেড হ্যাং, কাঁধ নিচে স্থির", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Pull until the chin clears the bar", bn: "থুতনি বারের ওপরে আনুন", ok: (a, lo) => a < lo + 3 },
    { en: "Lower with control — no swinging", bn: "নিয়ন্ত্রণে নামুন — ঝাঁকুনি নয়", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  deadH: [
    { en: "Grip the bar, body still", bn: "বার ধরুন, শরীর স্থির", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Shoulders active, pulled slightly down", bn: "কাঁধ সক্রিয়, সামান্য নিচে", ok: (a, _lo, hi) => a > hi - 3, hold: 4 },
    { en: "Breathe steadily and keep holding", bn: "নিয়মিত শ্বাস নিয়ে ধরে রাখুন", ok: (a, _lo, hi) => a > hi - 3, hold: 4 },
  ],
  hangR: [
    { en: "Hang tall, shoulders packed down", bn: "সোজা ঝুলুন, কাঁধ নিচে স্থির", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Raise knees toward the chest", bn: "হাঁটু বুকের দিকে তুলুন", ok: (a, lo) => a < lo + 4 },
    { en: "Lower slowly — no swinging", bn: "ধীরে নামুন — ঝাঁকুনি নয়", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  dip: [
    { en: "Support on the bars, arms straight", bn: "বারে ভর দিয়ে হাত সোজা", ok: (a, _lo, hi) => a > hi - 2 },
    { en: "Lower until elbows hit 90°", bn: "কনুই ৯০° পর্যন্ত নামুন", ok: (a, lo) => a < lo + 3 },
    { en: "Press back up to full lockout", bn: "ঠেলে পুরো সোজা হোন", ok: (a, _lo, hi) => a > hi - 2 },
  ],
  burpee: [
    { en: "Stand tall, then squat hands to floor", bn: "সোজা দাঁড়িয়ে হাত মেঝেতে স্কোয়াট", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Kick back to a rigid plank", bn: "পা পেছনে ফেলে শক্ত প্ল্যাংক", ok: (a, lo) => a < lo + 6 },
    { en: "Feet in, jump up explosively", bn: "পা এনে জোরে লাফিয়ে উঠুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  lsit: [
    { en: "Support on hands, shoulders down", bn: "হাতে ভর, কাঁধ নিচে", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Lift both straight legs to parallel", bn: "দুই পা সোজা করে সমান্তরালে তুলুন", ok: (a, lo) => a < lo + 6, hold: 2 },
    { en: "Keep breathing and hold the L", bn: "শ্বাস নিতে থাকুন, L ধরে রাখুন", ok: (a, lo) => a < lo + 6, hold: 3 },
  ],
  soccer: [
    { en: "Light on toes, knees soft, ball in front", bn: "আঙুলে হালকা, হাঁটু নরম, বল সামনে", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Strike or touch through the ball", bn: "বলের মধ্য দিয়ে স্ট্রাইক বা টাচ", ok: (a, lo) => a < lo + 6 },
    { en: "Recover to a balanced stance", bn: "ভারসাম্যে ফিরে আসুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  cricket: [
    { en: "Stance set, eyes level", bn: "স্ট্যান্স সেট, চোখ সমান", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Swing or rotate with a straight arm", bn: "সোজা হাতে সুইং বা ঘূর্ণন", ok: (a, lo) => a < lo + 6 },
    { en: "Recover to a balanced finish", bn: "ভারসাম্যের সাথে শেষ করুন", ok: (a, _lo, hi) => a > hi - 3 },
  ],
  basket: [
    { en: "Athletic stance, ball ready", bn: "অ্যাথলেটিক স্ট্যান্স, বল প্রস্তুত", ok: (a, lo) => a < lo + 8 },
    { en: "Extend fully and release", bn: "পুরো লম্বা হয়ে রিলিজ", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Follow through, land soft", bn: "ফলো-থ্রু, নরমে নামুন", ok: (a, _lo, hi) => a > hi - 3, hold: 1 },
  ],
  footb: [
    { en: "Grip and wind up", bn: "গ্রিপ করে উইন্ড-আপ", ok: (a, lo) => a < lo + 8 },
    { en: "Rotate hips and drive the throw", bn: "নিতম্ব ঘুরিয়ে থ্রো", ok: (a, _lo, hi) => a > hi - 3 },
    { en: "Follow through", bn: "ফলো-থ্রু", ok: (a, _lo, hi) => a > hi - 3, hold: 1 },
  ],
};

function ExFig({ ex, cls = "", big = false, orbit = false, anim = false }: { ex: Exercise; cls?: string; big?: boolean; orbit?: boolean; anim?: boolean }) {
  const rootRef = useRef<SVGSVGElement | null>(null);
  const refs = useRef<Record<string, SVGElement | null>>({});
  const backG = useRef<SVGGElement | null>(null);
  const frontG = useRef<SVGGElement | null>(null);
  const limbG = useRef<Record<string, SVGGElement | null>>({});
  const visRef = useRef(true);
  const yawRef = useRef(Math.PI / 2 + ((ex.id % 5) - 2) * 0.35);
  const velRef = useRef(0);
  const dragRef = useRef<{ x: number } | null>(null);
  const lastIntRef = useRef(0);
  const phaseRef = useRef((ex.id * 0.618033) % 1);

  const gen = MOT[ex.tpl.key] ?? genSquat;
  const pal = PALS[ex.id % PALS.length];
  const bulk = 0.96 + 0.1 * ((ex.id % 3) / 2);
  const hotZones = TZONE[ex.tpl.key] ?? [];
  const dur = (DUR[ex.tpl.key] ?? 2) * (0.88 + 0.28 * (((ex.id * 7) % 5) / 4));
  const uid = `f${ex.id}`;
  const height = big ? "w-full h-52 sm:h-60" : "w-full h-24";

  useEffect(() => {
    const cols: Record<ColKey, number[]> = {
      shirt: rgbOf(pal.shirt), pants: rgbOf(pal.pants), skin: rgbOf(pal.skin), shoe: rgbOf(pal.pantsD),
    };
    const hot = new Set(hotZones);
    const hotShade = (zn: number) => shadeRgb(HOT_RGB, 0.18 * (1 - zn * 0.5));
    const isHot = (zk?: string) => !!zk && hot.has(zk);
    const colOf = (k: ColKey, zn: number) => shadeRgb(cols[k], 0.12 * (1 - zn * 0.85));
    const F = 300, SC = EQ[ex.id] === "bar" ? 0.87 : 1.06, FY = EQ[ex.id] === "bar" ? 95 : 105;
    const place: Record<string, "b" | "f"> = {};
    const set = (k: string, a: string, val: string | number) => {
      const e = refs.current[k]; if (e) e.setAttribute(a, String(val));
    };
    type PP = [number, number, number, number, number];
    let cs = 1, sn = 0, shift = 0;
    const PS = (p: V3): PP => {
      const y = p[1] < 1.2 ? 1.2 : p[1];
      const X = p[0] * cs - p[2] * sn, Z = p[0] * sn + p[2] * cs;
      const s = F / (F + Z);
      return [60 + X * SC * s + shift, FY - y * SC * s, s, Math.max(0, Math.min(1, (s - 0.87) / 0.27)), Z];
    };
    const P: Record<string, PP> = {};
    const hull2 = (pts: [number, number][]): [number, number][] => {
      const S = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
      const lo: number[][] = [];
      for (const p of S) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
      const up: number[][] = [];
      for (let i = S.length - 1; i >= 0; i--) { const p = S[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
      lo.pop(); up.pop();
      return lo.concat(up) as [number, number][];
    };
    const draw = () => {
      const j0 = gen(phaseRef.current, ex.id);
      const j = ex.id % 2 === 1 ? mirrorJ(j0) : j0;
      for (const [sh, el, ha, l1, l2] of [["shL", "elL", "haL", UPARM, FOREARM], ["shR", "elR", "haR", UPARM, FOREARM], ["hiL", "knL", "anL", THIGH, SHIN], ["hiR", "knR", "anR", THIGH, SHIN]] as const) {
        const A = j[sh], B = j[ha];
        const d = len3(v3(B[0] - A[0], B[1] - A[1], B[2] - A[2]));
        const maxD = (l1 + l2) * 0.995;
        if (d > maxD) {
          const dir = nrm3(v3(B[0] - A[0], B[1] - A[1], B[2] - A[2]));
          j[ha] = v3(A[0] + dir[0] * maxD, A[1] + dir[1] * maxD, A[2] + dir[2] * maxD);
          j[el] = ik(A, j[ha], l1, l2, j[el]);
        }
      }
      if (Math.abs(j.che[1] - j.pel[1]) > 16.8) {
        for (const sd of ["L", "R"] as const) {
          const sh = j[`sh${sd}`], el = j[`el${sd}`], ha = j[`ha${sd}`];
          if (sh[1] - ha[1] > 18 && sh[1] - el[1] > 8 && Math.abs(el[0] - sh[0]) < 4 && Math.abs(ha[0] - sh[0]) < 5) {
            const dz = 2.6;
            j[`el${sd}`] = v3(el[0], el[1], el[2] + dz);
            j[`ha${sd}`] = v3(ha[0], ha[1], ha[2] + dz);
          }
        }
      }
      const yaw = yawRef.current;
      cs = Math.cos(yaw); sn = Math.sin(yaw);
      shift = 0;
      const keys = Object.keys(j);
      let sumX = 0;
      for (const k of keys) { P[k] = PS(j[k]); sumX += P[k][0]; }
      shift = 60 - sumX / keys.length;
      for (const k of keys) P[k][0] += shift;
      const bone = (a: string, b: string, w: number, ck: ColKey, ek: string, zk?: string, dk = 0, hz?: string) => {
        const A = P[a], B = P[b]; if (!A || !B) return;
        const s = (A[2] + B[2]) / 2, zn = (A[3] + B[3]) / 2;
        const M = PS(mix3(j[a], j[b], 0.5));
        const col = isHot(zk) || (!!hz && isHot(hz)) ? hotShade(zn) : shadeRgb(cols[ck], 0.12 * (1 - zn * 0.85) + dk);
        set(`${ek}1`, "x1", A[0].toFixed(1)); set(`${ek}1`, "y1", A[1].toFixed(1));
        set(`${ek}1`, "x2", M[0].toFixed(1)); set(`${ek}1`, "y2", M[1].toFixed(1));
        set(`${ek}1`, "stroke-width", (w * bulk * s).toFixed(2));
        set(`${ek}1`, "stroke", col);
        set(`${ek}2`, "x1", M[0].toFixed(1)); set(`${ek}2`, "y1", M[1].toFixed(1));
        set(`${ek}2`, "x2", B[0].toFixed(1)); set(`${ek}2`, "y2", B[1].toFixed(1));
        set(`${ek}2`, "stroke-width", (w * 0.7 * bulk * s).toFixed(2));
        set(`${ek}2`, "stroke", col);
      };
      const pel = j.pel, che = j.che;
      const upT = nrm3(v3(che[0] - pel[0], che[1] - pel[1], che[2] - pel[2]));
      const fT: V3 = v3(0, -upT[2], upT[1]);
      const tp = (ref: V3, l: number, u: number, f: number): V3 =>
        v3(ref[0] + l, ref[1] + upT[1] * u + fT[1] * f, ref[2] + upT[2] * u + fT[2] * f);
      const lowBoost = 2.4 * (1 - Math.abs(upT[1]));
      const tpb = (ref: V3, l: number, u: number, f: number): V3 =>
        (f === 0 ? tp(ref, l, u, f) : tp(ref, l, u, f + Math.sign(f) * lowBoost));
      const crotchY = Math.min(P.hiL[1], P.hiR[1]) + 1.2;
      const spreadGap = Math.abs(P.knL[0] - P.knR[0]) > 9 && Math.abs(P.knL[1] - P.knR[1]) < 6;
      const clampCrotch = (pts: PP[]) => (spreadGap ? pts.map((q) => (q[1] > crotchY ? [q[0], crotchY, q[2], q[3], q[4]] as PP : q)) : pts);
      const crPath = (pts: [number, number][]) => {
        const n = pts.length;
        let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
        for (let i = 0; i < n; i++) {
          const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
          d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
        }
        return d + "Z";
      };
      const sil = (r0: V3, W: number, D: number, u: number): [PP, PP] => {
        let L: PP | null = null, R: PP | null = null;
        for (let i = 0; i < 22; i++) {
          const th = (i / 22) * Math.PI * 2;
          const p0 = PS(tpb(r0, W * Math.cos(th), u, D * Math.sin(th)));
          const q = spreadGap && p0[1] > crotchY ? ([p0[0], crotchY, p0[2], p0[3], p0[4]] as PP) : p0;
          if (!L || q[0] < L[0]) L = q;
          if (!R || q[0] > R[0]) R = q;
        }
        return [L as PP, R as PP];
      };
      const loftLoop = (SL: [V3, number, number, number][], capB: [number, number][], capT: [number, number][]) => {
        const rails = SL.map(([r, W, D, u]) => sil(r, W, D, u));
        return clampCrotch([
          ...rails.map((r) => [r[0][0], r[0][1], 0, 0, 0] as PP),
          ...capB.map((q) => [q[0], q[1], 0, 0, 0] as PP),
          ...rails.slice().reverse().map((r) => [r[1][0], r[1][1], 0, 0, 0] as PP),
          ...capT.map((q) => [q[0], q[1], 0, 0, 0] as PP),
        ]).map((q) => [q[0], q[1]] as [number, number]);
      };
      const torS = (P.pel[2] + P.che[2]) / 2, torZn = (P.pel[3] + P.che[3]) / 2;
      const TOR_SL: [V3, number, number, number][] = [
        [che, 9.0, 3.0, 2.6], [che, 8.7, 4.6, 0],
        [mix3(pel, che, 0.78), 7.5, 4.3, 0],
        [mix3(pel, che, 0.56), 6.5, 3.9, 0],
        [mix3(pel, che, 0.38), 7.0, 4.9, 0],
        [mix3(pel, che, 0.10), 7.5, 4.5, 0],
        [pel, 5.6, 3.6, -2.2],
      ];
      const torLoop = loftLoop(TOR_SL,
        [[...PS(tpb(pel, 0, -2.5, 1.4))].slice(0, 2) as [number, number], [...PS(tpb(pel, 0, -2.7, 0.2))].slice(0, 2) as [number, number], [...PS(tpb(pel, 0, -2.5, -1.0))].slice(0, 2) as [number, number]],
        [[...PS(tp(che, 3.5, 4.0, 0.2))].slice(0, 2) as [number, number], [...PS(tp(che, 0, 4.6, 0.3))].slice(0, 2) as [number, number], [...PS(tp(che, -3.5, 4.0, 0.2))].slice(0, 2) as [number, number]]);
      set("tor", "d", crPath(torLoop));
      set("tor", "stroke-width", (0.9 * torS).toFixed(2));
      set("tor", "fill", isHot("torso") ? `url(#hotg${uid})` : `url(#tg${uid})`);
      set("tor", "stroke", isHot("torso") ? shadeRgb(HOT_RGB, 0.35) : shadeRgb(cols.shirt, 0.45));
      const HIP_SL: [V3, number, number, number][] = [
        [mix3(pel, che, 0.16), 7.9, 4.7, 0],
        [pel, 8.0, 4.9, 0],
        [pel, 6.8, 4.4, -1.4],
        [pel, 5.8, 3.8, -2.6],
      ];
      const hipLoop = loftLoop(HIP_SL,
        [[...PS(tpb(pel, 0, -2.6, 1.2))].slice(0, 2) as [number, number], [...PS(tpb(pel, 0, -2.8, 0))].slice(0, 2) as [number, number], [...PS(tpb(pel, 0, -2.6, -1.2))].slice(0, 2) as [number, number]],
        []);
      set("hip", "d", crPath(hipLoop));
      const hipFill = isHot("hips") ? hotShade(torZn) : colOf("pants", torZn);
      set("hip", "fill", hipFill);
      set("hip", "stroke", hipFill);
      set("hip", "stroke-width", (0.9 * torS).toFixed(2));
      const bC = PS(tp(mix3(pel, che, 0.38), 0, 0, 4.0));
      set("bel", "cx", bC[0].toFixed(1)); set("bel", "cy", bC[1].toFixed(1));
      set("bel", "rx", (2.8 * bC[2]).toFixed(2)); set("bel", "ry", (2.0 * bC[2]).toFixed(2));
      set("bel", "opacity", (0.06 * bC[2]).toFixed(2));
      set("bel", "fill", "#000000");
      const spA = (Math.atan2(P.che[1] - P.pel[1], P.che[0] - P.pel[0]) * 180) / Math.PI;
      const front3d = 0.45 + 0.55 * Math.abs(cs);
      const qH = PS(tp(mix3(pel, che, 0.55), 0.6, 0.5, 2.4));
      set("thl", "cx", qH[0].toFixed(1)); set("thl", "cy", qH[1].toFixed(1));
      set("thl", "rx", (2.4 * qH[2]).toFixed(2)); set("thl", "ry", (6.8 * qH[2]).toFixed(2));
      set("thl", "transform", `rotate(${spA.toFixed(1)} ${qH[0].toFixed(1)} ${qH[1].toFixed(1)})`);
      set("thl", "opacity", (0.12 * front3d).toFixed(3));
      for (const sd of ["L", "R"] as const) {
        const sign = sd === "L" ? -1 : 1;
        const dC = PS(tp(che, sign * 9.2, 2.4, 0.4));
        set(`dd${sd}`, "cx", dC[0].toFixed(1)); set(`dd${sd}`, "cy", dC[1].toFixed(1));
        set(`dd${sd}`, "r", (3.3 * bulk * dC[2]).toFixed(2));
        set(`dd${sd}`, "fill", isHot("delts") ? hotShade(dC[3]) : colOf("shirt", dC[3]));
        set(`dd${sd}`, "stroke-width", (0.9 * dC[2]).toFixed(2));
        const hC = dC;
        set(`dh${sd}`, "cx", hC[0].toFixed(1)); set(`dh${sd}`, "cy", hC[1].toFixed(1));
        set(`dh${sd}`, "r", (3.3 * bulk * hC[2]).toFixed(2));
        set(`dh${sd}`, "fill", hotShade(hC[3]));
        set(`dh${sd}`, "stroke", shadeRgb(HOT_RGB, 0.4));
        set(`dh${sd}`, "stroke-width", (0.9 * hC[2]).toFixed(2));
        set(`dh${sd}`, "opacity", isHot("delts") ? "0.96" : "0");
      }
      bone("che", "nec", 5.4, "skin", "t_cn", "torso");
      bone("che", "shL", 6.0, "shirt", "t_csL", "torso", 0, "delts");
      bone("che", "shR", 6.0, "shirt", "t_csR", "torso", 0, "delts");
      bone("pel", "hiL", 6.6, "pants", "t_hpL", "hips");
      bone("pel", "hiR", 6.6, "pants", "t_hpR", "hips");
      bone("hiL", "knL", 8.6, "pants", "t_hkL", "legs");
      bone("knL", "anL", 6.6, "pants", "t_kaL", "shins");
      bone("hiR", "knR", 8.6, "pants", "t_hkR", "legs");
      bone("knR", "anR", 6.6, "pants", "t_kaR", "shins");
      bone("shL", "elL", 5.8, "shirt", "t_seL", "arms", 0.09);
      bone("elL", "haL", 4.8, "skin", "t_ehL", "farms", 0.04);
      bone("shR", "elR", 5.8, "shirt", "t_seR", "arms");
      bone("elR", "haR", 4.8, "skin", "t_ehR", "farms");
      const H = P.hed;
      if (H) {
        const s = H[2];
        const upH = nrm3(v3(j.hed[0] - j.nec[0], j.hed[1] - j.nec[1], j.hed[2] - j.nec[2]));
        const fH: V3 = v3(0, -upH[2], upH[1]);
        const rotZf = fH[2] * cs;
        const noseOp = Math.max(0, Math.min(1, (0.25 - rotZf) * 1.8)) * 0.6;
        set("hdF", "cx", H[0].toFixed(1)); set("hdF", "cy", H[1].toFixed(1));
        set("hdF", "r", (6.3 * s).toFixed(2)); set("hdF", "stroke-width", (1.4 * s).toFixed(2));
        const nC = PS(v3(j.hed[0] + fH[0] * 4.6, j.hed[1] + fH[1] * 4.6 + 0.9, j.hed[2] + fH[2] * 4.6));
        set("nos", "cx", nC[0].toFixed(1)); set("nos", "cy", nC[1].toFixed(1));
        set("nos", "r", (1.0 * s).toFixed(2)); set("nos", "opacity", noseOp.toFixed(2));
      }
      for (const sd of ["L", "R"] as const) {
        const ha = j[`ha${sd}`], el = j[`el${sd}`];
        const dir = nrm3(v3(ha[0] - el[0], ha[1] - el[1], ha[2] - el[2]));
        const hp = PS(v3(ha[0] + dir[0] * 1.2, ha[1] + dir[1] * 1.2, ha[2] + dir[2] * 1.2));
        set(`hn${sd}`, "cx", hp[0].toFixed(1)); set(`hn${sd}`, "cy", hp[1].toFixed(1));
        set(`hn${sd}`, "r", (2.3 * bulk * hp[2]).toFixed(2));
        set(`hn${sd}`, "fill", colOf("skin", hp[3]));
        const A = P[`an${sd}`], B = P[`to${sd}`];
        const cx = (A[0] + B[0]) / 2, cy = (A[1] + B[1]) / 2;
        const ang = Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI;
        const pl = Math.hypot(B[0] - A[0], B[1] - A[1]);
        const rx = Math.max(2.4, pl * 0.5 + 1.5), ry = Math.max(1.3, pl * 0.18 + 1.1);
        const tf = `rotate(${ang.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})`;
        for (const k of [`fs${sd}`, `ft${sd}`]) {
          set(k, "transform", tf); set(k, "cx", cx.toFixed(1)); set(k, "cy", cy.toFixed(1));
          set(k, "rx", rx.toFixed(2)); set(k, "ry", ry.toFixed(2));
        }
        set(`fs${sd}`, "ry", (ry + 0.9).toFixed(2));
        set(`fs${sd}`, "fill", "#3f3f3f");
        set(`ft${sd}`, "fill", colOf("shoe", (A[3] + B[3]) / 2));
      }
      /* ---- equipment ---- */
      const eq = EQ[ex.id];
      const eqOn = (k: string, on: boolean) => set(k, "opacity", on ? "1" : "0");
      if (eq === "bar" || eq === "dip") {
        const hx1 = Math.min(P.haL[0], P.haR[0]), hx2 = Math.max(P.haL[0], P.haR[0]);
        const by = (P.haL[1] + P.haR[1]) / 2 - 0.9;
        const pad = eq === "dip" ? 4 : 13;
        const xL = hx1 - pad, xR = hx2 + pad;
        set("barH", "x1", xL.toFixed(1)); set("barH", "x2", xR.toFixed(1)); set("barH", "y1", by.toFixed(1)); set("barH", "y2", by.toFixed(1));
        set("barPL", "x1", xL.toFixed(1)); set("barPL", "x2", xL.toFixed(1)); set("barPL", "y1", by.toFixed(1)); set("barPL", "y2", "107");
        set("barPR", "x1", xR.toFixed(1)); set("barPR", "x2", xR.toFixed(1)); set("barPR", "y1", by.toFixed(1)); set("barPR", "y2", "107");
        eqOn("barH", true); eqOn("barPL", true); eqOn("barPR", true);
      } else { eqOn("barH", false); eqOn("barPL", false); eqOn("barPR", false); }
      if (eq === "bench") {
        const anchor = ex.id === 24 ? [P.toR, P.toR] : ex.id === 49 ? [P.toL, P.toR] : [P.haL, P.haR];
        const ay = Math.min(anchor[0][1], anchor[1][1]) - 1.6;
        const bx1 = Math.min(anchor[0][0], anchor[1][0]) - 9, bx2 = Math.max(anchor[0][0], anchor[1][0]) + 9;
        set("bchT", "x1", bx1.toFixed(1)); set("bchT", "x2", bx2.toFixed(1)); set("bchT", "y1", ay.toFixed(1)); set("bchT", "y2", ay.toFixed(1));
        set("bchL1", "x1", (bx1 + 2).toFixed(1)); set("bchL1", "x2", (bx1 + 2).toFixed(1)); set("bchL1", "y1", ay.toFixed(1)); set("bchL1", "y2", "107");
        set("bchL2", "x1", (bx2 - 2).toFixed(1)); set("bchL2", "x2", (bx2 - 2).toFixed(1)); set("bchL2", "y1", ay.toFixed(1)); set("bchL2", "y2", "107");
        eqOn("bchT", true); eqOn("bchL1", true); eqOn("bchL2", true);
      } else { eqOn("bchT", false); eqOn("bchL1", false); eqOn("bchL2", false); }
      if (eq === "kb") {
        const kx = (P.haL[0] + P.haR[0]) / 2, ky = (P.haL[1] + P.haR[1]) / 2 + 1;
        set("kb", "transform", `translate(${kx.toFixed(1)} ${ky.toFixed(1)}) scale(${(P.haL[2] * bulk).toFixed(3)})`);
        eqOn("kb", true);
      } else eqOn("kb", false);
      if (eq === "db") {
        for (const sd of ["L", "R"] as const) {
          const ha = P[`ha${sd}`], el = P[`el${sd}`];
          const ang = Math.atan2(ha[1] - el[1], ha[0] - el[0]) * 180 / Math.PI + 90;
          set(`db_${sd}`, "transform", `translate(${ha[0].toFixed(1)} ${ha[1].toFixed(1)}) rotate(${ang.toFixed(1)}) scale(${(ha[2] * bulk).toFixed(3)})`);
          eqOn(`db_${sd}`, true);
        }
      } else { eqOn("db_L", false); eqOn("db_R", false); }
      const sid = ex.id;
      const ballG = sid >= 138 && sid <= 144 ? "ballEq" : sid >= 146 && sid <= 148 ? "ballCk" : sid >= 149 && sid <= 152 ? "ballBb" : sid === 153 || sid === 155 ? "ballFb" : null;
      if (ballG) {
        const bp = sportBall(phaseRef.current, sid, j);
        if (bp) {
          const pr = PS(bp[0]);
          set(ballG, "transform", `translate(${pr[0].toFixed(1)} ${pr[1].toFixed(1)}) rotate(${bp[1].toFixed(0)}) scale(${(pr[2] * bulk).toFixed(3)})`);
          eqOn(ballG, true);
        } else eqOn(ballG, false);
      }
      if (sid === 149 || sid === 151) {
        const ha = PS(v3(17, 71, 17));
        set("hoopG", "transform", `translate(${ha[0].toFixed(1)} ${ha[1].toFixed(1)}) scale(${(ha[2] * bulk).toFixed(3)})`);
        eqOn("hoopG", true);
      } else eqOn("hoopG", false);
      if (sid >= 140 && sid <= 142) {
        const ga = PS(v3(0, 1.2, 38));
        set("goalG", "transform", `translate(${ga[0].toFixed(1)} ${ga[1].toFixed(1)}) scale(${(ga[2] * bulk).toFixed(3)})`);
        eqOn("goalG", true);
      } else eqOn("goalG", false);
      if (eq === "bat") {
        const midPP = (a: PP, b: PP): PP => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, a[3], a[4]];
        const m = midPP(P.haL, P.haR), e = midPP(P.elL, P.elR);
        let dx = m[0] - e[0], dy = m[1] - e[1];
        const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
        const sc = m[2] * bulk;
        set("batH", "x1", (m[0] - dx * 2.6 * sc).toFixed(1)); set("batH", "x2", m[0].toFixed(1));
        set("batH", "y1", (m[1] - dy * 2.6 * sc).toFixed(1)); set("batH", "y2", m[1].toFixed(1));
        set("batH", "stroke-width", (1.7 * sc).toFixed(2));
        set("batB", "x1", m[0].toFixed(1)); set("batB", "x2", (m[0] + dx * 12.5 * sc).toFixed(1));
        set("batB", "y1", m[1].toFixed(1)); set("batB", "y2", (m[1] + dy * 12.5 * sc).toFixed(1));
        set("batB", "stroke-width", (3.4 * sc).toFixed(2));
        eqOn("batH", true); eqOn("batB", true);
      } else { eqOn("batH", false); eqOn("batB", false); }
      eqOn("mat", eq === "mat");
      const baseY = Math.min(P.anL[1], P.anR[1]);
      const lift = Math.max(0, FY - 2 - baseY);
      const cxS = (P.pel[0] + P.anL[0] + P.anR[0]) / 3;
      set("shd", "cx", cxS.toFixed(1)); set("shd", "cy", (FY + 3.5).toFixed(1));
      set("shd", "rx", Math.max(7, 17 * P.pel[2] * (1 - lift / 130)).toFixed(1));
      set("shd", "opacity", Math.max(0.06, 0.3 * (1 - lift / 150)).toFixed(2));
      const zOf = (ns2: string[]) => ns2.reduce((acc, n) => acc + (P[n] ? P[n][4] : 0), 0) / ns2.length;
      const zT = zOf(["pel", "che", "nec"]);
      const limbs: [string, string[]][] = [
        ["legL", ["hiL", "knL", "anL"]], ["legR", ["hiR", "knR", "anR"]],
        ["armL", ["shL", "elL", "haL"]], ["armR", ["shR", "elR", "haR"]],
      ];
      for (const [name, parts] of limbs) {
        const want = zOf(parts) > zT ? "b" : "f";
        const g = limbG.current[name];
        if (g && place[name] !== want) {
          const target = want === "b" ? backG.current : frontG.current;
          if (target) { target.appendChild(g); place[name] = want; }
        }
      }
    };
    const reduced = typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let io: IntersectionObserver | undefined;
    const root = rootRef.current;
    if (root && typeof IntersectionObserver !== "undefined") {
      io = new IntersectionObserver((es) => { visRef.current = es[0]?.isIntersecting ?? true; }, { rootMargin: "60px" });
      io.observe(root);
    }
    if (!anim || reduced) {
      phaseRef.current = 0.2 + 0.5 * ((ex.id * 0.618033) % 1);
      draw();
      return () => io?.disconnect();
    }
    const step: TickFn = (_t, dt, frame) => {
      if (!visRef.current || ((frame + ex.id) & 1)) return;
      phaseRef.current = (phaseRef.current + dt / dur) % 1;
      if (!dragRef.current && performance.now() - lastIntRef.current > 3000) {
        yawRef.current += (orbit ? 0.3 : 0.42) * dt;
      }
      yawRef.current += velRef.current * dt;
      velRef.current *= Math.pow(0.04, dt);
      draw();
    };
    const unsub = subTick(step);
    draw();
    return () => { unsub(); io?.disconnect(); };
  }, [ex.id, dur, orbit, pal, gen, anim, hotZones, bulk]);

  const ref = (k: string) => (el: SVGElement | null) => { refs.current[k] = el; };
  const limbRef = (k: string) => (el: SVGGElement | null) => { limbG.current[k] = el; };
  const leg = (S: string) => (
    <g ref={limbRef(`leg${S}`)}>
      <line ref={ref(`t_hk${S}1`)} strokeLinecap="round" />
      <line ref={ref(`t_hk${S}2`)} strokeLinecap="round" />
      <line ref={ref(`t_ka${S}1`)} strokeLinecap="round" />
      <line ref={ref(`t_ka${S}2`)} strokeLinecap="round" />
      <ellipse ref={ref(`fs${S}`)} />
      <ellipse ref={ref(`ft${S}`)} />
    </g>
  );
  const arm = (S: string) => (
    <g ref={limbRef(`arm${S}`)}>
      <line ref={ref(`t_se${S}1`)} strokeLinecap="round" />
      <line ref={ref(`t_se${S}2`)} strokeLinecap="round" />
      <line ref={ref(`t_eh${S}1`)} strokeLinecap="round" />
      <line ref={ref(`t_eh${S}2`)} strokeLinecap="round" />
      <circle ref={ref(`hn${S}`)} />
      <g ref={ref(`db_${S}`)} opacity="0">
        <line x1="-2.3" x2="2.3" stroke="#78716c" strokeWidth="1.1" />
        <ellipse cx="-2.3" rx="1" ry="2.7" fill="#292524" />
        <ellipse cx="2.3" rx="1" ry="2.7" fill="#292524" />
      </g>
    </g>
  );
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!orbit) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { x: e.clientX };
    velRef.current = 0;
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    yawRef.current += dx * 0.013;
    velRef.current = dx * 0.013 * 18;
    lastIntRef.current = performance.now();
  };
  const onUp = () => { dragRef.current = null; };

  return (
    <svg
      ref={rootRef} viewBox="0 0 120 118" className={cls || height} aria-hidden="true"
      style={orbit ? { touchAction: "none", cursor: dragRef.current ? "grabbing" : "grab" } : undefined}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
    >
      <defs>
        <radialGradient id={`hg3d${uid}`} cx="0.42" cy="0.36" r="0.95">
          <stop offset="0" stopColor={tint(pal.skin, 0.16)} />
          <stop offset="0.7" stopColor={pal.skin} />
          <stop offset="1" stopColor={shade(pal.skin, 0.18)} />
        </radialGradient>
        <linearGradient id={`tg${uid}`} x1="0" y1="0" x2="0.15" y2="1">
          <stop offset="0" stopColor={tint(pal.shirt, 0.5)} />
          <stop offset="0.6" stopColor={pal.shirt} />
          <stop offset="1" stopColor={shade(pal.shirt, 0.2)} />
        </linearGradient>
        <linearGradient id={`hotg${uid}`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0" stopColor="#f87171" />
          <stop offset="0.55" stopColor="#dc2626" />
          <stop offset="1" stopColor="#7f1d1d" />
        </linearGradient>
        <filter id={`bl3d${uid}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" /></filter>
      </defs>
      <rect ref={ref("mat")} x="12" y="99.5" width="96" height="7" rx="3.5" fill="#0f766e" stroke="#2dd4bf" strokeOpacity="0.3" strokeWidth="0.5" opacity="0" />
      <ellipse ref={ref("shd")} cx="60" cy="106.5" rx="16" ry="3.2" fill="#000" opacity="0.28" filter={`url(#bl3d${uid})`} />
      <g stroke="#a8a29e" strokeLinecap="round" fill="none">
        <line ref={ref("barH")} strokeWidth="2.4" opacity="0" />
        <line ref={ref("barPL")} strokeWidth="1.5" opacity="0" />
        <line ref={ref("barPR")} strokeWidth="1.5" opacity="0" />
        <line ref={ref("bchT")} stroke="#57534e" strokeWidth="3.4" opacity="0" />
        <line ref={ref("bchL1")} stroke="#44403c" strokeWidth="1.5" opacity="0" />
        <line ref={ref("bchL2")} stroke="#44403c" strokeWidth="1.5" opacity="0" />
      </g>
      <g ref={ref("hoopG")} opacity="0">
        <rect x="-7.5" y="-27" width="15" height="17" rx="1" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.6" />
        <rect x="-3" y="-23" width="6" height="5" fill="none" stroke="#94a3b8" strokeWidth="0.5" />
        <line x1="-5" y1="0" x2="5" y2="0" stroke="#f97316" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="0" cy="0" rx="5" ry="1.5" fill="none" stroke="#f97316" strokeWidth="0.9" />
        <path d="M-5 0 L-3.2 6.5 M5 0 L3.2 6.5 M-1.7 0.2 L-1.1 6.6 M1.7 0.2 L1.1 6.6 M0 0.3 L0 6.7" stroke="#cbd5e1" strokeWidth="0.4" opacity="0.8" />
      </g>
      <g ref={ref("goalG")} opacity="0">
        <line x1="-20" y1="0" x2="-20" y2="-34" stroke="#fafaf9" strokeWidth="1.6" opacity="0.9" />
        <line x1="20" y1="0" x2="20" y2="-34" stroke="#fafaf9" strokeWidth="1.6" opacity="0.9" />
        <line x1="-20" y1="-34" x2="20" y2="-34" stroke="#fafaf9" strokeWidth="1.6" opacity="0.9" />
        <g stroke="#d6d3d1" strokeWidth="0.35" opacity="0.5">
          <line x1="-10" y1="0" x2="-10" y2="-34" /><line x1="0" y1="0" x2="0" y2="-34" /><line x1="10" y1="0" x2="10" y2="-34" />
          <line x1="-20" y1="-8.5" x2="20" y2="-8.5" /><line x1="-20" y1="-17" x2="20" y2="-17" /><line x1="-20" y1="-25.5" x2="20" y2="-25.5" />
        </g>
      </g>
      <g ref={backG} />
      <g>
        <path ref={ref("hip")} fill={pal.pants} strokeLinejoin="round" />
        <path ref={ref("tor")} fill={`url(#tg${uid})`} strokeLinejoin="round" />
        <ellipse ref={ref("bel")} opacity="0" />
        <ellipse ref={ref("thl")} fill="#ffffff" opacity="0" filter={`url(#bl3d${uid})`} />
        <line ref={ref("t_cn1")} strokeLinecap="round" /><line ref={ref("t_cn2")} strokeLinecap="round" />
        <line ref={ref("t_csL1")} strokeLinecap="round" /><line ref={ref("t_csL2")} strokeLinecap="round" />
        <line ref={ref("t_csR1")} strokeLinecap="round" /><line ref={ref("t_csR2")} strokeLinecap="round" />
        <circle ref={ref("ddL")} stroke="#57534e" />
        <circle ref={ref("ddR")} stroke="#57534e" />
        <line ref={ref("t_hpL1")} strokeLinecap="round" /><line ref={ref("t_hpL2")} strokeLinecap="round" />
        <line ref={ref("t_hpR1")} strokeLinecap="round" /><line ref={ref("t_hpR2")} strokeLinecap="round" />
        <circle ref={ref("hdF")} fill={`url(#hg3d${uid})`} stroke="#241c14" />
        <circle ref={ref("nos")} fill={shade(pal.skinD, 0.25)} opacity="0" />
        <g ref={ref("kb")} opacity="0">
          <path d="M-2.4 -0.8 A2.4 2.4 0 0 1 2.4 -0.8" stroke="#78716c" strokeWidth="1.1" fill="none" />
          <circle cy="2" r="3" fill="#292524" stroke="#0c0a09" strokeWidth="1" />
        </g>
      </g>
      <g ref={frontG}>
        {leg("L")}{leg("R")}{arm("L")}{arm("R")}
      </g>
      <g ref={ref("ballEq")} opacity="0">
        <circle r="3.3" fill="#f5f5f4" stroke="#a8a29e" strokeWidth="0.5" />
        <path d="M-1.2 -0.6 L0 -1.8 L1.2 -0.6 L0.7 0.9 L-0.7 0.9 Z" fill="#292524" opacity="0.85" />
        <circle cx="-2" cy="1.4" r="0.55" fill="#292524" opacity="0.7" />
        <circle cx="2" cy="1.4" r="0.55" fill="#292524" opacity="0.7" />
      </g>
      <g ref={ref("ballBb")} opacity="0">
        <circle r="3.3" fill="#ea580c" stroke="#7c2d12" strokeWidth="0.5" />
        <line x1="-3.3" x2="3.3" stroke="#7c2d12" strokeWidth="0.45" />
        <line y1="-3.3" y2="3.3" stroke="#7c2d12" strokeWidth="0.45" />
      </g>
      <g ref={ref("ballFb")} opacity="0">
        <ellipse rx="4.3" ry="2.7" fill="#92400e" stroke="#5b280b" strokeWidth="0.5" />
        <line x1="-3.4" x2="3.4" stroke="#fafaf9" strokeWidth="0.55" />
        <line x1="-2.2" x2="-2.2" y1="-0.9" y2="0.9" stroke="#fafaf9" strokeWidth="0.45" />
        <line x1="0" x2="0" y1="-1.2" y2="1.2" stroke="#fafaf9" strokeWidth="0.45" />
        <line x1="2.2" x2="2.2" y1="-0.9" y2="0.9" stroke="#fafaf9" strokeWidth="0.45" />
      </g>
      <g ref={ref("ballCk")} opacity="0">
        <circle r="2.9" fill="#b91c1c" stroke="#7f1d1d" strokeWidth="0.5" />
        <path d="M-2.9 0 A2.9 2.9 0 0 1 2.9 0" fill="none" stroke="#fca5a5" strokeWidth="0.45" opacity="0.85" />
        <path d="M-2.9 0 A2.9 2.9 0 0 0 2.9 0" fill="none" stroke="#fca5a5" strokeWidth="0.45" opacity="0.5" />
      </g>
      <line ref={ref("batH")} stroke="#292524" strokeWidth="1.7" strokeLinecap="round" opacity="0" />
      <line ref={ref("batB")} stroke="#e7d8b0" strokeWidth="3.4" strokeLinecap="round" opacity="0" />
      <g>
        <circle ref={ref("dhL")} opacity="0" />
        <circle ref={ref("dhR")} opacity="0" />
      </g>
    </svg>
  );
}

interface Exercise { id: number; name: string; nameBn: string; cat: string; tpl: Template; down: number; up: number; lvl: 1 | 2 | 3; }
const LVL_OVR: Record<number, 1 | 2 | 3> = {
  6: 2, 10: 3, 13: 2, 14: 2, 15: 3, 16: 2, 17: 2,
  22: 2, 24: 2, 25: 3, 26: 2, 28: 2, 29: 2, 30: 2, 31: 3,
  34: 3, 35: 1, 36: 3, 37: 3, 38: 1, 43: 2,
  45: 1, 47: 3, 48: 1, 49: 3, 50: 3, 51: 3, 53: 3, 54: 3,
  61: 3, 63: 3, 65: 3,
  69: 3, 70: 1, 71: 1, 73: 3,
  81: 2, 85: 3, 88: 3, 91: 2,
  99: 2,
  107: 2, 110: 2, 111: 2,
  115: 3, 116: 3, 120: 3, 121: 3, 122: 3, 124: 1,
  126: 3, 129: 3, 131: 3, 133: 3, 134: 3, 136: 2, 137: 1,
  141: 2, 142: 2, 144: 2, 146: 2, 147: 2, 148: 3, 151: 2, 155: 2,
};
const EXERCISES: Exercise[] = EX_DEFS.map(([name, nameBn, cat, tpl, d, u], i) => ({
  id: i, name, nameBn, cat, tpl, down: d ?? tpl.down, up: u ?? tpl.up, lvl: LVL_OVR[i] ?? tpl.info.lvl,
}));
const CATS = ["All", "Squat", "Lunge", "Hinge", "Push", "Press", "Pull", "Arms", "Calisthenics", "Core", "Yoga", "Cardio", "Soccer", "Cricket", "Basketball", "Football"];
const CATS_BN: Record<string, string> = { All: "সব", Squat: "স্কোয়াট", Lunge: "লাঞ্জ", Hinge: "হিঞ্জ", Push: "পুশ", Press: "প্রেস", Pull: "পুল", Arms: "হাত", Calisthenics: "ক্যালিস্থেনিকস", Core: "কোর", Yoga: "যোগ", Cardio: "কার্ডিও", Soccer: "ফুটবল", Cricket: "ক্রিকেট", Basketball: "বাস্কেটবল", Football: "আমেরিকান ফুটবল" };

const ADJ = [
  { en: "your knees drift inward under fatigue — try a band above the knees", bn: "ক্লান্তিতে আপনার হাঁটু ভেতরে যায় — হাঁটুর ওপর ব্যান্ড ব্যবহার করে দেখুন" },
  { en: "slow the descent 2 seconds to build control", bn: "নিয়ন্ত্রণের জন্য ২ সেকেন্ড ধীরে নামুন" },
  { en: "film from the side next time for a cleaner angle read", bn: "পরের বার পাশ থেকে ফিল্ম করুন, কোণ ভালো পড়া যাবে" },
  { en: "keep 2 clean reps in the tank — stop before form breaks", bn: "ফর্ম ভাঙার আগেই থামুন, ২টি ভালো রেপ জমা রাখুন" },
  { en: "your range improved this session — keep the same depth next set", bn: "এই সেশনে রেঞ্জ বেড়েছে — পরের সেটে একই গভীরতা রাখুন" },
];

/* ============================================================
   AI coach — offline planner & Q&A engine (runs 100% in-browser)
   ============================================================ */
type PlanItem = { exId: number; sets: number; reps: string };
type Plan = { goal: string; days: number; lvl: number; items: PlanItem[][] };

const FOCUS: Record<string, { en: string[]; bn: string[] }> = {
  muscle: { en: ["Full Body A", "Full Body B", "Upper Push", "Lower Body", "Upper Pull", "Legs & Core"], bn: ["ফুল বডি এ", "ফুল বডি বি", "আপার পুশ", "লোয়ার বডি", "আপার পুল", "পা ও কোর"] },
  fat: { en: ["HIIT Lower", "Cardio Core", "Full Body Burn", "Legs & Sweat", "Upper Burn"], bn: ["HIIT লোয়ার", "কার্ডিও কোর", "ফুল বডি বার্ন", "পা ও ঘাম", "আপার বার্ন"] },
  mobility: { en: ["Flow A", "Flow B", "Deep Stretch", "Core & Balance"], bn: ["ফ্লো এ", "ফ্লো বি", "ডিপ স্ট্রেচ", "কোর ও ব্যালান্স"] },
};

function genPlan(goal: string, days: number, lvl: number): Plan {
  const maxLvl = goal === "mobility" ? 3 : lvl === 1 ? 2 : lvl === 2 ? 2 : 3;
  const pools: Record<string, string[]> = {
    muscle: ["Push", "Press", "Pull", "Arms", "Squat", "Lunge", "Hinge", "Calisthenics", "Core"],
    fat: ["Cardio", "Squat", "Lunge", "Calisthenics", "Core", "Hinge", "Push", "Cardio", "Core"],
    mobility: ["Yoga", "Core", "Yoga", "Hinge"],
  };
  const pool = pools[goal] ?? pools.muscle;
  const per = goal === "mobility" ? 4 : lvl === 1 ? 4 : 5;
  const items: PlanItem[][] = [];
  for (let d = 0; d < days; d++) {
    const dayItems: PlanItem[] = [];
    for (let k = 0; k < per; k++) {
      const c = pool[(d * 2 + k) % pool.length];
      const opts = EXERCISES.filter((e) => e.cat === c && e.lvl <= maxLvl);
      if (!opts.length) continue;
      let idx = (d * 3 + k * 2) % opts.length;
      let tries = 0;
      while (tries < opts.length && dayItems.some((it) => it.exId === opts[idx].id)) { idx = (idx + 1) % opts.length; tries++; }
      const e = opts[idx];
      const sets = goal === "mobility" ? 2 : goal === "fat" ? 3 : lvl === 3 ? 4 : 3;
      const reps = e.tpl.hold ? "30s" : goal === "mobility" ? "45s" : goal === "fat" ? "12-15" : lvl === 1 ? "10-12" : lvl === 2 ? "8-12" : "6-10";
      dayItems.push({ exId: e.id, sets, reps });
    }
    if (dayItems.length) items.push(dayItems);
  }
  return { goal, days, lvl, items };
}

function coachReply(qRaw: string, lang: "en" | "bn", goal: string): string {
  const q = qRaw.toLowerCase();
  const has = (...ws: string[]) => ws.some((w) => q.includes(w));
  const bn = lang === "bn";
  if (has("rep", "set", "রেপ", "সেট")) {
    return bn
      ? goal === "fat" ? "ওজন কমাতে: প্রতি ব্যায়ামে ৩ সেট × ১২-১৫ রেপ, ৩০-৪৫ সেকেন্ড বিরতি।" : goal === "mobility" ? "ফ্লেক্সিবিলিটির জন্য: ২ সেট × ৩০-৪৫ সেকেন্ড ধরে রাখুন।" : "পেশি বাড়াতে: ৩-৪ সেট × ৮-১২ রেপ। শেষ দুই রেপ কঠিন লাগলেই কঠিনতা ঠিক আছে।"
      : goal === "fat" ? "For fat loss: 3 sets × 12-15 reps per exercise, short 30-45s rests." : goal === "mobility" ? "For mobility: 2 sets of 30-45s holds." : "For muscle: 3-4 sets × 8-12 reps. The last 2 reps should feel hard.";
  }
  if (has("plan", "routine", "schedule", "প্ল্যান", "রুটিন")) {
    return bn ? "উপরে লক্ষ্য, লেভেল ও দিন বাছুন, তারপর \"আমার প্ল্যান বানাও\" চাপুন — আমি সেট ও রেপসহ পুরো রুটিন সাজিয়ে দেব।" : "Pick your goal, level and days on the left, then press Generate my plan — I'll build the full routine with sets and reps.";
  }
  if (has("fat", "weight", "lose", "ওজন", "চর্বি")) {
    return bn ? "ওজন কমাতে: সপ্তাহে ৩-৪ দিন Jumping Jack, High Knees, Squat ও Mountain Climber — কম বিরতিতে বেশি রেপ, সাথে হালকা ক্যালরি ঘাটতি।" : "For fat loss: 3-4 days a week of Jumping Jacks, High Knees, Squats and Mountain Climbers — high reps, short rests, plus a mild calorie deficit.";
  }
  if (has("muscle", "bulk", "strong", "মাসল", "পেশি", "শক্ত")) {
    return bn ? "পেশির জন্য: Push-up, Squat, Lunge ও Row ধরনের ব্যায়াম ৩-৪ সেট × ৮-১২ রেপ। প্রতি সপ্তাহে ১-২ রেপ বাড়ান।" : "For muscle: prioritize Push-ups, Squats, Lunges and Rows at 3-4 sets × 8-12 reps. Add 1-2 reps each week — progressive overload.";
  }
  if (has("begin", "start", "new", "শুরু", "নতুন")) {
    return bn ? "নতুন হলে: সপ্তাহে ৩ দিন, প্রতিদিন ৪টি ব্যায়াম × ২ সেট। আগে ফর্ম, পরে সংখ্যা।" : "Beginner: 3 days a week, 4 exercises × 2 sets each. Form first, numbers later.";
  }
  if (has("pain", "hurt", "knee", "ব্যাথা", "ব্যথা")) {
    return bn ? "ব্যাথা হলে থামুন। হাঁটুর ব্যাথায় Squat-এ হাঁটু বাইরের দিকে রাখুন; পিঠের ব্যাথায় Hinge-এ পিঠ সোজা রাখুন। দীর্ঘস্থায়ী ব্যাথায় ডাক্তার দেখান।" : "Stop if you feel pain. For knees: push knees outward and squat shallower. For back: keep the spine neutral in hinges. See a doctor for persistent pain.";
  }
  if (has("protein", "diet", "eat", "food", "খাবার", "প্রোটিন")) {
    return bn ? "খাবার: প্রতিদিন শরীরের ওজন × ১.৬ গ্রাম প্রোটিন টার্গেট করুন, প্রতি বেলায় প্রোটিন রাখুন, পানি বেশি পান করুন।" : "Nutrition: aim for ~1.6g of protein per kg of body weight daily, include protein in every meal, and stay hydrated.";
  }
  if (q.length >= 4) {
    const hit = EXERCISES.find((e) => e.name.toLowerCase().includes(q));
    if (hit) {
      const m = hit.tpl.info.m.slice(0, 3).join(", ");
      const cue = bn ? hit.tpl.cue.bn : hit.tpl.cue.en;
      const name = bn ? hit.nameBn : hit.name;
      return bn ? `${name}: ${cue} এটা ${m}-কে কাজ করায়। ৩ সেট × ৮-১২ রেপ দিয়ে শুরু করুন।` : `${name}: ${cue} It targets ${m}. Start with 3 sets × 8-12 reps.`;
    }
  }
  return bn ? "আমি রেপ, সেট, রুটিন আর ব্যায়াম নিয়ে সাহায্য করতে পারি। যেমন: \"squat কীভাবে করব?\" বা \"ওজন কমানোর প্ল্যান\"।" : "I can help with reps, sets, routines and specific exercises. Try: \"how do I squat?\" or \"fat loss plan\".";
}

/* ============================================================
   Pose engine (MediaPipe via CDN, with graceful fallback)
   ============================================================ */
const LM = { NOSE: 0, SH_L: 11, SH_R: 12, EL_L: 13, EL_R: 14, WR_L: 15, WR_R: 16, HIP_L: 23, HIP_R: 24, KN_L: 25, KN_R: 26, AN_L: 27, AN_R: 28 };
const BONES = [[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];

function angleDeg(a: any, b: any, c: any) {
  const v1 = [a.x - b.x, a.y - b.y], v2 = [c.x - b.x, c.y - b.y];
  const dot = v1[0] * v2[0] + v1[1] * v2[1];
  const m = Math.hypot(v1[0], v1[1]) * Math.hypot(v2[0], v2[1]) || 1e-6;
  return (Math.acos(Math.max(-1, Math.min(1, dot / m))) * 180) / Math.PI;
}

async function loadPoseEngine() {
  const dynImport = new Function("u", "return import(u)");
  const visionUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";
  const vision: any = await dynImport(visionUrl);
  const files = await vision.FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
  const make = (delegate: string) => vision.PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task", delegate },
    runningMode: "VIDEO", numPoses: 1,
  });
  try { return await make("GPU"); } catch { return await make("CPU"); }
}

/* ============================================================
   Exercise detail sheet
   ============================================================ */
function ExDetail({ ex, t, lang, onClose, onStart }: {
  ex: Exercise; t: (typeof STR)["en"]; lang: "en" | "bn"; onClose: () => void; onStart: (e: Exercise) => void;
}) {
  const info = ex.tpl.info;
  const lvlName = ex.lvl === 1 ? t.lvl1 : ex.lvl === 2 ? t.lvl2 : t.lvl3;
  const steps = lang === "bn" ? info.s.bn : info.s.en;
  const muscles = lang === "bn" ? info.mb : info.m;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92vh] overflow-y-auto bg-[#14120E] border border-white/10 sm:rounded-3xl rounded-t-3xl shadow-2xl shadow-black/50">
        <button onClick={onClose} aria-label={t.close}
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/[0.05] border border-amber-300/30 text-stone-300 hover:text-white hover:border-amber-300/30/60 flex items-center justify-center transition-colors">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <ExFig ex={ex} big orbit anim />
        <p className="text-[11px] text-center text-amber-200/50 -mt-1 mb-1">{t.drag360}</p>
        <p className="text-[11px] text-center text-amber-300/80 -mt-1 mb-2">{t.hotHint}</p>
        <div className="p-5">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-300/40 text-amber-300 font-medium">{lang === "bn" ? CATS_BN[ex.cat] : ex.cat}</span>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-300/30 text-stone-300">{t.level}: {lvlName}</span>
            <span className="text-[11px] px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-300/30 text-stone-300">
              {ex.tpl.hold ? `${t.hold}: 30` : `${t.repTarget}: 10`}
            </span>
          </div>
          <button onClick={onClose} className="block text-left w-full">
            <h2 className="font-display text-xl font-bold leading-snug hover:text-amber-300 transition-colors">{lang === "bn" ? ex.nameBn : ex.name}</h2>
          </button>
          <p className="mt-1 text-xs font-medium text-amber-400">{t.tip}: {lang === "bn" ? ex.tpl.cue.bn : ex.tpl.cue.en}</p>

          <h3 className="mt-5 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.about}</h3>
          <p className="mt-1.5 text-sm text-stone-300 leading-relaxed">{lang === "bn" ? info.d.bn : info.d.en}</p>

          <h3 className="mt-5 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.muscles}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {muscles.map((m, i) => (
              <span key={m + i} className="text-xs px-2.5 py-1 rounded-full bg-amber-400/10 border border-amber-300/30 text-stone-200">{m}</span>
            ))}
          </div>

          <h3 className="mt-5 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.howTo}</h3>
          <ol className="mt-2 space-y-2">
            {steps.map((s, i) => (
              <li key={i} className="flex gap-2.5 text-sm text-stone-300 leading-relaxed">
                <span className="shrink-0 w-5 h-5 rounded-full bg-amber-400/10 border border-amber-300/40 text-amber-300 text-[11px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>

          <button onClick={() => onStart(ex)}
            className="mt-6 w-full bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold py-3 rounded-xl transition-colors">
            {t.startSet} →
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   App
   ============================================================ */
type RepRec = { n: number; ok: boolean; note: string };

function SiteFooter({ t }: { t: (typeof STR)["en"] }) {
  return (
    <footer className="mt-16 border-t border-white/10 pt-12 pb-10 text-center">
      <p className="font-display text-3xl md:text-5xl font-extrabold tracking-tight">Form<span className="text-amber-300">Coach</span></p>
      <p className="mt-3 text-sm text-stone-400 max-w-md mx-auto leading-relaxed">{t.tagline}</p>
      <div className="mx-auto mt-8 h-px w-16 bg-amber-300/40" />
      <p className="mt-6 text-xs text-amber-200/50">{t.disclaimer}</p>
      <p className="mt-1.5 text-[11px] tracking-wide text-amber-200/40">
        Made by <span className="text-amber-300/80">FormCoach</span> · © 2026 · Runs in your browser
      </p>
    </footer>
  );
}

/* ============================================================
   Liability / medical disclaimer gate
   ============================================================ */
function AgreeGate({ lang, onLang, t, onAgree }: {
  lang: "en" | "bn"; onLang: () => void; t: (typeof STR)["en"]; onAgree: () => void;
}) {
  return (
    <div className="min-h-screen bg-black/40 text-stone-100 font-sans relative overflow-hidden flex items-center justify-center px-4">
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-32 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <button onClick={onLang}
        className="absolute top-5 right-5 text-sm px-3 py-1.5 rounded-full border border-amber-300/30 bg-[#14120E] hover:border-amber-300/60 transition-colors">{t.lang}</button>
      <div className="relative w-full max-w-md bg-[#14120E] border border-amber-300/25 rounded-3xl shadow-2xl shadow-amber-500/5 p-7 sm:p-9">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-300 to-yellow-600 flex items-center justify-center text-black font-extrabold font-display text-lg shadow-lg shadow-amber-500/25">FC</div>
          <span className="font-display font-bold text-xl tracking-tight">FormCoach</span>
        </div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">{t.agreeT}</h1>
        <p className="text-sm text-stone-400 leading-relaxed mt-3">{t.agreeP}</p>
        <ul className="mt-5 space-y-2.5">
          <li className="flex gap-2.5 text-sm text-stone-300"><span className="text-amber-300 mt-0.5">•</span>{t.agreeL1}</li>
          <li className="flex gap-2.5 text-sm text-stone-300"><span className="text-amber-300 mt-0.5">•</span>{t.agreeL2}</li>
        </ul>
        <button onClick={onAgree}
          className="mt-7 w-full bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold text-sm px-6 py-3.5 rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.01]">
          {t.agreeBtn}
        </button>
        <p className="text-xs text-stone-600 text-center mt-4">{t.agreeFoot}</p>
        <p className="font-display text-xs tracking-wide text-amber-200/40 text-center mt-5 pt-4 border-t border-white/10">Made by <span className="text-amber-300/80">FormCoach</span> · 2026 · v2.8</p>
      </div>
    </div>
  );
}

export default function App() {
  const [agreed, setAgreed] = useState(() => {
    try { return typeof window !== "undefined" && window.localStorage.getItem("fc-agree-v1") === "1"; } catch { return false; }
  });
  const agree = () => {
    try { window.localStorage.setItem("fc-agree-v1", "1"); } catch {}
    setAgreed(true);
  };
  const [langState, setLangState] = useState<"en" | "bn">("en");
  const t = STR[langState];
  const [view, setView] = useState<"landing" | "home" | "planner" | "session" | "results">("landing");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [ex, setEx] = useState<Exercise | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [reps, setReps] = useState(0);
  const [score, setScore] = useState(100);
  const [secs, setSecs] = useState(0);
  const [fb, setFb] = useState({ text: STR.en.ready, tone: "good" as "good" | "warn" | "bad" });
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "sim" | "error">("idle");
  const [streamOn, setStreamOn] = useState(false);
  const [angle, setAngle] = useState(0);
  const [log, setLog] = useState<RepRec[]>([]);
  const [running, setRunning] = useState(false);
  const [target] = useState(10);
  const [goal, setGoal] = useState("muscle");
  const [pdays, setPdays] = useState(3);
  const [plvl, setPlvl] = useState(1);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [planSaved, setPlanSaved] = useState(false);
  const [chat, setChat] = useState<{ who: "you" | "ai"; text: string }[]>([]);
  const [chatIn, setChatIn] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lmRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const stRef = useRef({ zone: 0 as 0 | 1 | 2, lastRepT: 0, started: false });
  const stepRef = useRef({ idx: 0, acc: 0, done: [] as boolean[], lapUntil: 0 });
  const [stepUI, setStepUI] = useState<{ idx: number; done: boolean[]; pass: boolean; lap: boolean; prog: number }>({ idx: 0, done: [], pass: false, lap: false, prog: 0 });

  const filtered = useMemo(() => EXERCISES.filter((e) =>
    (cat === "All" || e.cat === cat) &&
    (e.name.toLowerCase().includes(query.toLowerCase()) || e.nameBn.includes(query))
  ), [query, cat]);

  const speak = useCallback((text: string) => {
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = langState === "bn" ? "bn-BD" : "en-US";
      u.rate = 1.1;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(u);
    } catch {}
  }, [langState]);

  const resetSession = () => {
    setReps(0); setScore(100); setSecs(0); setLog([]);
    setFb({ text: STR[langState].ready, tone: "good" });
    stRef.current = { zone: 0, lastRepT: 0, started: false };
    stepRef.current = { idx: 0, acc: 0, done: [], lapUntil: 0 };
    setStepUI({ idx: 0, done: [], pass: false, lap: false, prog: 0 });
  };
  const fstepsUI = useMemo(() => (ex ? (FSTEPS[ex.tpl.key] ?? defFSteps(ex.tpl)) : []), [ex]);

  /* ---- AI planner ---- */
  useEffect(() => {
    try {
      const raw = localStorage.getItem("fc_plan_v1");
      if (raw) { setPlan(JSON.parse(raw) as Plan); setPlanSaved(true); }
    } catch {}
  }, []);
  const sendQ = (text: string) => {
    const q = text.trim();
    if (!q) return;
    setChat((c) => [...c, { who: "you" as const, text: q }, { who: "ai" as const, text: coachReply(q, langState, goal) }].slice(-14));
  };
  const doGen = () => { setPlan(genPlan(goal, pdays, plvl)); setPlanSaved(false); };
  const doSave = () => {
    if (!plan) return;
    try { localStorage.setItem("fc_plan_v1", JSON.stringify(plan)); setPlanSaved(true); } catch {}
  };

  const openExercise = (e: Exercise) => { setEx(e); setDetail(null); setView("session"); resetSession(); };

  const startCamera = useCallback(async () => {
    if (!ex) return;
    setStatus("loading");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 960 }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        try { await videoRef.current.play(); } catch {}
      }
      setStreamOn(true);
      if (!lmRef.current) lmRef.current = await loadPoseEngine();
      setStatus("live");
      setFb({ text: t.ready, tone: "good" });
    } catch {
      setStatus("sim");
      setFb({ text: t.modelFail, tone: "warn" });
    }
  }, [ex, t]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setStreamOn(false);
    setRunning(false);
    setStatus("idle");
  }, []);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); }, []);

  useEffect(() => {
    if (status !== "live" && status !== "sim") return;
    let mounted = true;
    const tpl = ex!.tpl;
    const down = ex!.down, up = ex!.up;
    const fsteps = FSTEPS[tpl.key] ?? defFSteps(tpl);
    let lastStepT = 0;

    const stepChk = (a: number, now: number) => {
      const dt = lastStepT ? Math.min(0.1, (now - lastStepT) / 1000) : 0.016;
      lastStepT = now;
      const st = stepRef.current;
      const cur = fsteps[st.idx];
      if (!cur) return;
      const ok = cur.ok(a, down, up);
      const lap = now < st.lapUntil;
      if (ok) {
        if (cur.hold) {
          st.acc += dt;
          if (st.acc < cur.hold) {
            const prog = Math.round((st.acc / cur.hold) * 20) / 20;
            setStepUI((u) => (u.idx === st.idx && u.pass && !u.lap && u.done === st.done && u.prog === prog ? u : { idx: st.idx, done: st.done, pass: true, lap, prog }));
            return;
          }
        }
        st.acc = 0;
        const done = st.done.slice(); done[st.idx] = true;
        if (st.idx + 1 >= fsteps.length) {
          st.idx = 0; st.done = []; st.lapUntil = now + 2600;
          setStepUI({ idx: 0, done, pass: true, lap: true, prog: 0 });
          if (running) { setScore((sc) => Math.min(100, sc + 2)); speak(t.stepDoneAll); }
        } else {
          st.idx++; st.done = done;
          setStepUI({ idx: st.idx, done, pass: false, lap, prog: 0 });
        }
      } else {
        st.acc = Math.max(0, st.acc - dt * 2);
        const prog = cur.hold ? Math.round((st.acc / cur.hold) * 20) / 20 : 0;
        setStepUI((u) => (u.idx === st.idx && !u.pass && u.lap === lap && u.done === st.done && u.prog === prog ? u : { idx: st.idx, done: st.done, pass: false, lap, prog }));
      }
    };

    const judgeRep = (reached: boolean, a: number) => {
      const now = performance.now();
      const n = reps + 1;
      const tooFast = now - stRef.current.lastRepT < 1200;
      stRef.current.lastRepT = now;
      setReps(n);
      if (reached && !tooFast) {
        setScore((s) => Math.min(100, s + 2));
        setFb({ text: t.good, tone: "good" });
        setLog((l) => [{ n, ok: true, note: "✓ " + t.fullRange }, ...l].slice(0, 8));
        speak(langState === "bn" ? "ভালো" : "Good");
      } else if (tooFast) {
        setScore((s) => Math.max(20, s - 6));
        setFb({ text: t.fast, tone: "warn" });
        setLog((l) => [{ n, ok: false, note: "⚠ " + t.slowDown }, ...l].slice(0, 8));
      } else {
        setScore((s) => Math.max(20, s - 9));
        setFb({ text: t.shallow, tone: "bad" });
        setLog((l) => [{ n, ok: false, note: "⚠ " + t.shallow }, ...l].slice(0, 8));
        speak(t.goDeeper);
      }
      void a;
    };

    const processAngles = (pts: { x: number; y: number; z?: number }[] | null) => {
      if (!pts || pts.length < 33) return;
      const [i, j, k] = tpl.primary;
      const a = angleDeg(pts[i], pts[j], pts[k]);
      setAngle(Math.round(a));
      const cv = canvasRef.current, vd = videoRef.current;
      if (cv && vd) {
        cv.width = vd.videoWidth || 640; cv.height = vd.videoHeight || 480;
        const ctx = cv.getContext("2d")!;
        ctx.clearRect(0, 0, cv.width, cv.height);
        const W = cv.width, H = cv.height;
        const scale = 1.25, ox = W / 2, oy = H / 2;
        ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 4; ctx.lineCap = "round";
        for (const [p, q] of BONES) {
          const P = pts[p], Q = pts[q];
          if (!P || !Q) continue;
          ctx.beginPath();
          ctx.moveTo(ox + (0.5 - P.x) * W * scale, oy + (P.y - 0.5) * H * scale);
          ctx.lineTo(ox + (0.5 - Q.x) * W * scale, oy + (Q.y - 0.5) * H * scale);
          ctx.stroke();
        }
        ctx.fillStyle = "#f43f5e";
        for (const idx of [tpl.primary[1], tpl.primary[0], tpl.primary[2]]) {
          const P = pts[idx];
          ctx.beginPath(); ctx.arc(ox + (0.5 - P.x) * W * scale, oy + (P.y - 0.5) * H * scale, 6, 0, 7); ctx.fill();
        }
      }
      const below = a < down, above = a > up;
      stepChk(a, performance.now());
      const s = stRef.current;
      if (tpl.invert) {
        if (s.zone === 0 && a < down) s.zone = 1;
        else if (s.zone === 1 && a > up) { s.zone = 0; if (running) judgeRep(true, a); }
      } else {
        if (s.zone === 0 && above) s.zone = 1;
        else if (s.zone === 1 && below) { s.zone = 2; if (running) speak(t.goDeeper); }
        else if (s.zone === 2 && above) { s.zone = 0; if (running) judgeRep(true, a); }
      }
    };

    const simTick = () => {
      const s = stRef.current;
      const ph = (performance.now() / 2200) % 1;
      const a = tpl.invert
        ? down + 20 + Math.sin(ph * Math.PI * 2) * 72
        : up - 10 + Math.sin(ph * Math.PI * 2) * 55;
      setAngle(Math.round(a));
      stepChk(a, performance.now());
      const prevZone = s.zone;
      const below = a < down, above = a > up;
      if (tpl.invert) {
        if (s.zone === 0 && a < down) s.zone = 1;
        else if (s.zone === 1 && a > up) s.zone = 0;
      } else {
        if (s.zone === 0 && above) s.zone = 1;
        else if (s.zone === 2 && above) s.zone = 0;
        else if (s.zone === 1 && below) s.zone = 2;
      }
      if (running && prevZone !== s.zone && s.zone === 0) judgeRep(true, a);
    };

    const loop = () => {
      if (!mounted) return;
      const vd = videoRef.current;
      if (status === "live" && vd && vd.readyState >= 2 && lmRef.current) {
        const res = lmRef.current.detectForVideo(vd, performance.now());
        processAngles(res?.landmarks?.[0] ?? null);
      } else if (status === "sim") {
        simTick();
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => { mounted = false; cancelAnimationFrame(rafRef.current); };
  }, [status, ex, running, reps, t, langState, speak]);

  useEffect(() => {
    if (!running || !ex?.tpl.hold || status === "idle" || status === "loading") return;
    const id = window.setInterval(() => {
      setSecs((v) => v + 1);
      if (secs > 0 && secs % 15 === 14) setScore((s) => Math.min(100, s + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, ex, status, secs]);

  const finish = () => { stopCamera(); setView("results"); };
  const tip = useMemo(() => ADJ[(ex?.id ?? 0) % ADJ.length], [ex]);

  const fmt = (e: Exercise) => (langState === "bn" ? e.nameBn : e.name);
  const toneCls = fb.tone === "good" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/40" : fb.tone === "warn" ? "text-amber-400 bg-amber-500/10 border-amber-500/40" : "text-rose-400 bg-rose-500/10 border-rose-500/40";

  const LangBtn = ({ cls = "" }: { cls?: string }) => (
    <button onClick={() => setLangState(langState === "en" ? "bn" : "en")}
      className={`text-sm px-3 py-1.5 rounded-full border border-amber-300/30 bg-[#14120E] hover:border-amber-300/30/60 transition-colors ${cls}`}>{t.lang}</button>
  );

  if (!agreed) {
    return <AgreeGate lang={langState} onLang={() => setLangState(langState === "en" ? "bn" : "en")} t={t} onAgree={agree} />;
  }

  /* ================= LANDING ================= */
  if (view === "landing") {
    return (
      <div className="min-h-screen bg-black/25 text-stone-100 font-sans relative overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-24 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <header className="relative max-w-7xl mx-auto px-5 sm:px-8 py-5 flex items-center justify-between">
          <span className="font-display text-lg font-bold">Form<span className="text-amber-300">Coach</span></span>
          <LangBtn />
        </header>
        <main className="relative max-w-7xl mx-auto px-5 sm:px-8 pb-16">
          <section className="relative text-center pt-16 pb-20 px-4 rounded-3xl overflow-hidden border border-white/10">
            <img src={heroImg} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#0B0A08]/55 via-[#0B0A08]/70 to-[#0B0A08]/90" />
            <div className="relative">
              <span className="inline-block text-xs bg-black/40 border border-amber-300/40 text-amber-300 rounded-full px-3 py-1 mb-6 backdrop-blur-sm">{t.noSignup}</span>
              <h1 className="font-display text-3xl md:text-5xl font-extrabold tracking-tight leading-tight max-w-2xl mx-auto drop-shadow-lg">
                {langState === "en" ? <>Your phone is now a<br /><span className="text-amber-300">personal form coach</span></> : <>আপনার ফোন এখন<br /><span className="text-amber-300">ব্যক্তিগত ফর্ম কোচ</span></>}
              </h1>
              <p className="text-stone-300 mt-5 max-w-xl mx-auto text-sm md:text-base leading-relaxed drop-shadow">{t.heroSub}</p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button onClick={() => setView("home")}
                  className="bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold text-base px-10 py-3.5 rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]">
                  {t.cta} →
                </button>
                <button onClick={() => setView("planner")}
                  className="border border-amber-300/50 bg-black/30 backdrop-blur-sm text-amber-300 font-semibold text-sm px-6 py-3.5 rounded-2xl hover:bg-black/50 transition-colors">
                  ✦ {t.aiCoach}
                </button>
              </div>
            </div>
          </section>
          <section className="grid md:grid-cols-3 gap-4">
            {[[t.feat1T, t.feat1S, "M13 2L3 14h7l-1 8 10-12h-7l1-8z", "text-amber-400"],
              [t.feat2T, t.feat2S, "M4 6h16M4 12h16M4 18h10", "text-amber-300"],
              [t.feat3T, t.feat3S, "M5 8l-3 3 3 3M9 11h.01M13 11h.01M19 5a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14z", "text-emerald-400"]].map(([ti, su, d, c]) => (
              <div key={ti} className="bg-white/[0.05] border border-white/10 rounded-2xl p-5">
                <svg viewBox="0 0 24 24" className={`w-6 h-6 mb-3 ${c}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                <p className="font-semibold text-sm mb-1">{ti}</p>
                <p className="text-xs text-stone-400 leading-relaxed">{su}</p>
              </div>
            ))}
          </section>
          <section className="mt-12">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {["Squat", "Push", "Cardio", "Yoga"].map((c) => (
                <button key={c} onClick={() => { setCat(c); setView("home"); }}
                  className="bg-white/[0.05] border border-white/10 hover:border-amber-300/60 rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5">
                  <ExFig ex={EXERCISES.find((e) => e.cat === c)!} />
                  <p className="text-xs text-amber-200/50 py-2 border-t border-white/10">{langState === "bn" ? CATS_BN[c] : c}</p>
                </button>
              ))}
            </div>
          </section>
          <SiteFooter t={t} />
        </main>
        {detail && <ExDetail ex={detail} t={t} lang={langState} onClose={() => setDetail(null)} onStart={openExercise} />}
      </div>
    );
  }

  /* ================= AI PLANNER ================= */
  if (view === "planner") {
    const chip = (on: boolean) => `text-xs px-3 py-1.5 rounded-full border transition-colors ${on ? "bg-amber-400/10 border-amber-300/60 text-amber-300" : "bg-[#14120E] border-white/10 text-stone-400 hover:border-amber-300/40"}`;
    const chatAll: { who: "you" | "ai"; text: string }[] = [{ who: "ai", text: t.coachHi }, ...chat];
    const CHIPS = langState === "bn" ? ["কত সেট করব?", "ওজন কমানোর প্ল্যান", "পেশি বাড়ানোর প্ল্যান"] : ["How many sets?", "Fat loss plan", "Muscle building plan"];
    return (
      <div className="min-h-screen bg-black/25 text-stone-100 font-sans">
        <header className="border-b border-white/10 bg-black/45 backdrop-blur-xl sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
            <button onClick={() => setView("home")} className="text-sm text-stone-400 hover:text-stone-200">‹ {t.back}</button>
            <p className="font-display text-lg font-bold">✦ {t.aiCoach}</p>
            <LangBtn />
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-5 sm:px-8 py-6 grid lg:grid-cols-2 gap-4 items-start">
          <section className="bg-[#14120E] border border-white/10 rounded-2xl p-5">
            <p className="text-xs text-amber-200/50 leading-relaxed">{t.plannerS}</p>
            <h3 className="mt-4 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.goal}</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[["muscle", t.gMuscle], ["fat", t.gFat], ["mobility", t.gMob]].map(([v, l]) => (
                <button key={v} onClick={() => setGoal(v)} className={chip(goal === v)}>{l}</button>
              ))}
            </div>
            <h3 className="mt-4 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.level}</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[[1, t.lvl1], [2, t.lvl2], [3, t.lvl3]].map(([v, l]) => (
                <button key={v} onClick={() => setPlvl(v as number)} className={chip(plvl === v)}>{l}</button>
              ))}
            </div>
            <h3 className="mt-4 text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.daysLbl}</h3>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {[2, 3, 4, 5].map((v) => (
                <button key={v} onClick={() => setPdays(v)} className={chip(pdays === v)}>{v}</button>
              ))}
            </div>
            <button onClick={doGen}
              className="mt-5 w-full bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold py-3 rounded-xl transition-colors">
              ✦ {t.genPlan}
            </button>
            {plan && (
              <div className="mt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.planFor}</h3>
                  <button onClick={doSave}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${planSaved ? "border-emerald-400/60 text-emerald-300 bg-emerald-400/10" : "border-amber-300/60 text-amber-300 hover:bg-amber-400/10"}`}>
                    {planSaved ? t.planSaved : t.savePlan}
                  </button>
                </div>
                <div className="mt-3 space-y-3">
                  {plan.items.map((day, di) => (
                    <div key={di} className="bg-black/40 border border-white/10 rounded-xl p-3">
                      <p className="text-xs font-bold text-amber-300 mb-2">
                        {t.dayW} {di + 1} · {(FOCUS[plan.goal] ?? FOCUS.muscle)[langState][di % (FOCUS[plan.goal] ?? FOCUS.muscle)[langState].length]}
                      </p>
                      <ul className="space-y-1.5">
                        {day.map((it) => {
                          const e = EXERCISES[it.exId];
                          if (!e) return null;
                          return (
                            <li key={it.exId} className="flex items-center justify-between gap-2">
                              <button onClick={() => openExercise(e)} className="text-sm text-stone-200 hover:text-amber-300 transition-colors text-left truncate">
                                {fmt(e)}
                              </button>
                              <span className="shrink-0 text-xs tabular-nums text-amber-300/90">{it.sets} × {it.reps}</span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
          <section className="bg-[#14120E] border border-white/10 rounded-2xl p-5 flex flex-col lg:sticky lg:top-24">
            <h3 className="text-[11px] uppercase tracking-wider text-amber-200/50 font-semibold">{t.chatT}</h3>
            <div className="mt-3 space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {chatAll.map((m, i) => (
                <div key={i} className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.who === "ai" ? "bg-black/40 border border-white/10 text-stone-200" : "ml-auto bg-amber-400/15 border border-amber-300/40 text-amber-100"}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              {CHIPS.map((c) => (
                <button key={c} onClick={() => sendQ(c)} className="text-[11px] px-2.5 py-1 rounded-full border border-amber-300/30 text-amber-200/80 hover:bg-amber-400/10 transition-colors">{c}</button>
              ))}
              {chat.length > 0 && (
                <button onClick={() => setChat([])} className="text-[11px] px-2.5 py-1 rounded-full border border-white/10 text-stone-500 hover:text-stone-300 transition-colors">{t.clear}</button>
              )}
            </div>
            <form onSubmit={(e) => { e.preventDefault(); sendQ(chatIn); setChatIn(""); }} className="mt-3 flex gap-2">
              <input value={chatIn} onChange={(e) => setChatIn(e.target.value)} placeholder={t.askPh}
                className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400" />
              <button type="submit" aria-label={t.chatT}
                className="shrink-0 w-10 h-10 rounded-xl bg-gradient-to-r from-amber-300 to-yellow-500 text-black font-bold flex items-center justify-center hover:from-amber-200 hover:to-yellow-400 transition-colors">→</button>
            </form>
          </section>
        </main>
        <SiteFooter t={t} />
      </div>
    );
  }

  /* ================= HOME ================= */
  if (view === "home") {
    return (
      <div className="min-h-screen bg-black/25 text-stone-100 font-sans">
        <header className="border-b border-white/10 bg-black/45 backdrop-blur-xl sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex items-center justify-between">
            <div>
              <button onClick={() => setView("landing")} className="text-left">
              <h1 className="font-display text-xl font-bold">Form<span className="text-amber-300">Coach</span></h1>
            </button>
              <p className="text-xs text-amber-200/50">{t.tagline}</p>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setView("planner")}
                className="text-xs px-3 py-1.5 rounded-full border border-amber-300/60 bg-amber-400/10 text-amber-300 font-semibold hover:bg-amber-400/20 transition-colors">✦ {t.aiCoach}</button>
              <LangBtn />
            </div>
          </div>
        </header>
        <main className="max-w-7xl mx-auto px-5 sm:px-8 py-6">
          <div className="flex gap-2 mb-4">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPh}
              className="w-full bg-[#14120E] border border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-amber-400" />
          </div>
          <div className="flex flex-wrap gap-2 mb-6">
            {CATS.map((c) => (
              <button key={c} onClick={() => setCat(c)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${cat === c ? "bg-amber-400/10 border-amber-300/60 text-amber-300" : "bg-[#14120E] border-white/10 text-stone-400 hover:border-amber-300/30/60"}`}>
                {langState === "bn" ? CATS_BN[c] : c}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-amber-200/50">{t.chooseEx} · {filtered.length}</p>
            <p className="text-xs text-amber-200/50">{t.tapHint}</p>
          </div>
          {filtered.length === 0 && <p className="text-sm text-amber-200/50">{t.noEx}</p>}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
            {filtered.map((e) => (
              <button key={e.id} onClick={() => setDetail(e)}
                className="text-left bg-[#14120E] border border-white/10 hover:border-amber-300/60 rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-amber-400/10 group">
                <ExFig ex={e} />
                <div className="px-4 py-3 border-t border-white/10 flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold group-hover:text-amber-300 transition-colors">{fmt(e)}</p>
                    <p className="text-xs text-amber-200/50 mt-0.5">
                      {langState === "bn" ? CATS_BN[e.cat] : e.cat} · {e.tpl.hold ? `${t.hold}: 30` : `${t.repTarget}: 10`}
                    </p>
                  </div>
                  <svg viewBox="0 0 24 24" className="w-4 h-4 mt-0.5 text-amber-200/50 group-hover:text-amber-300 transition-colors shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
                </div>
              </button>
            ))}
          </div>
          <SiteFooter t={t} />
        </main>
        {detail && <ExDetail ex={detail} t={t} lang={langState} onClose={() => setDetail(null)} onStart={openExercise} />}
      </div>
    );
  }

  /* ================= RESULTS ================= */
  if (view === "results" && ex) {
    const clean = log.filter((l) => l.ok).length;
    const bad = log.length - clean;
    return (
      <div className="min-h-screen bg-black/25 text-stone-100 font-sans">
        <main className="max-w-2xl mx-auto px-5 py-10">
          <h1 className="font-display text-2xl font-bold mb-1">{t.summary}</h1>
          <p className="text-sm text-stone-400 mb-6">{fmt(ex)}</p>
          <div className="grid grid-cols-3 gap-2 mb-4">
            {[[ex.tpl.hold ? `${secs}s` : `${reps}`, t.reps], [`${score}`, t.formScore], [ex.tpl.hold ? "—" : `${clean}`, t.clean]].map(([v, l]) => (
              <div key={l} className="bg-[#14120E] border border-white/10 rounded-2xl p-4 text-center">
                <p className="text-2xl font-bold text-amber-300">{v}</p>
                <p className="text-xs text-amber-200/50 mt-1">{l}</p>
              </div>
            ))}
          </div>
          <div className="bg-[#14120E] border border-white/10 rounded-2xl p-4 mb-4">
            <p className="text-xs uppercase tracking-wide text-amber-200/50 mb-2">{t.repLog} · {bad > 0 ? `${t.faulty}: ${bad}` : "100%"}</p>
            {log.length === 0 ? <p className="text-sm text-amber-200/50">{t.noReps}</p> : (
              <ul className="space-y-1.5">
                {log.map((l) => (
                  <li key={l.n} className="flex gap-2 text-sm">
                    <span className={`font-bold tabular-nums ${l.ok ? "text-emerald-400" : "text-rose-400"}`}>#{l.n}</span>
                    <span className={l.ok ? "text-stone-400" : "text-stone-300"}>{l.note}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="bg-purple-500/10 border border-amber-300/60/30 rounded-2xl p-4 mb-6">
            <p className="text-xs uppercase tracking-wide text-amber-300 mb-1">{t.tip}</p>
            <p className="text-sm text-stone-200">{langState === "bn" ? tip.bn : tip.en}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setView("session"); resetSession(); }}
              className="flex-1 bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold py-3 rounded-xl transition-colors">{t.reset}</button>
            <button onClick={() => setView("home")}
              className="flex-1 bg-[#14120E] border border-amber-300/30 py-3 rounded-xl text-stone-200 hover:border-amber-300/30/60 transition-colors">{t.back}</button>
          </div>
          <footer className="mt-6 text-center">
            <p className="font-display text-xs tracking-wide text-amber-200/40">Made by <span className="text-amber-300/80">FormCoach</span> · 2026 · v2.8</p>
          </footer>
        </main>
      </div>
    );
  }

  /* ================= SESSION ================= */
  return (
    <div className="min-h-screen bg-black/25 text-stone-100 font-sans">
      <header className="border-b border-white/10 sticky top-0 bg-black/45 backdrop-blur-xl z-10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-3 flex items-center justify-between gap-2">
          <button onClick={() => { stopCamera(); setView("home"); }} className="text-sm text-stone-400 hover:text-stone-200">‹ {t.back}</button>
          <p className="text-sm font-semibold flex items-center gap-2 truncate">
            {ex && (
              <button onClick={() => { stopCamera(); setView("home"); }} title={t.back}
                className="truncate hover:text-amber-300 transition-colors">{fmt(ex)}</button>
            )}
            {ex && (
              <button onClick={() => setDetail(ex)} title={t.details}
                className="w-6 h-6 shrink-0 rounded-full border border-amber-300/30 text-stone-400 hover:text-amber-300 hover:border-amber-300/60 text-xs font-bold flex items-center justify-center transition-colors">i</button>
            )}
          </p>
          <LangBtn cls="text-xs" />
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-5 sm:px-8 py-5 grid md:grid-cols-5 gap-4">
        <div className="md:col-span-3">
          <div className="relative bg-[#14120E] border border-white/10 rounded-2xl overflow-hidden aspect-[4/3]">
            <video ref={videoRef} playsInline muted className={`absolute inset-0 w-full h-full object-cover ${streamOn ? "" : "opacity-0"}`} style={{ transform: "scaleX(-1)" }} />
            <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${status === "live" ? "" : "hidden"}`} style={{ transform: "scaleX(-1)" }} />
            {status !== "live" && !streamOn && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                {ex && <div className="w-44 rounded-2xl overflow-hidden border border-white/10 shadow-lg shadow-amber-500/5"><ExFig ex={ex} orbit anim /></div>}
                <p className="text-sm text-stone-400 max-w-xs">{status === "loading" ? t.modelLoad : status === "sim" ? t.modelFail : t.camHint}</p>
                {(status === "idle" || status === "error") && (
                  <button onClick={startCamera} className="bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition-colors">{t.startCam}</button>
                )}
                {status === "loading" && <div className="w-6 h-6 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />}
              </div>
            )}
            {status !== "live" && streamOn && (
              <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-slate-950/70 border-t border-slate-600 px-3 py-2.5 text-center">
                {status === "loading" && <div className="w-4 h-4 shrink-0 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />}
                <p className="text-xs text-stone-300">{status === "loading" ? t.modelLoad : t.modelFail}</p>
              </div>
            )}
            {status === "live" && (
              <span className="absolute top-3 left-3 flex items-center gap-1.5 text-xs bg-slate-950/70 border border-slate-600 rounded-full px-2.5 py-1">
                <span className={`w-2 h-2 rounded-full ${running ? "bg-emerald-400 animate-pulse" : "bg-slate-500"}`} />
                {running ? t.tracking : t.standby}
              </span>
            )}
            {running && (
              <span className={`absolute top-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl border font-bold text-sm ${toneCls}`}>{fb.text}</span>
            )}
            {status === "live" && (
              <span className="absolute bottom-3 right-3 text-xs bg-slate-950/70 border border-slate-600 rounded-lg px-2.5 py-1 tabular-nums">
                {ex?.tpl.hold ? `${t.hold}: ${secs}` : `${angle}°`}
              </span>
            )}
          </div>
          <div className="flex gap-2 mt-3">
            {(status === "live" || status === "sim") && (
              <button onClick={() => setRunning((r) => !r)}
                className={`flex-1 py-3 rounded-xl font-bold text-sm transition-colors ${running ? "bg-amber-500/15 text-amber-700 border border-amber-500/50" : "bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black"}`}>
                {running ? t.pause : t.start}
              </button>
            )}
            {(status === "live" || status === "sim") && (
              <button onClick={finish} className="flex-1 py-3 rounded-xl font-bold text-sm bg-[#14120E] border border-amber-300/30 text-stone-200 hover:border-amber-300/30/60 transition-colors">{t.finish}</button>
            )}
          </div>
        </div>
        <div className="md:col-span-2 space-y-3">
          {ex && (
            <div className="relative bg-[#14120E] border border-white/10 rounded-2xl overflow-hidden">
              <ExFig ex={ex} orbit anim cls="w-full h-40" />
              <span className="absolute top-2 right-2 text-[10px] font-semibold uppercase tracking-wider text-amber-300/80 bg-black/40 border border-amber-300/30 rounded-full px-2 py-0.5">360°</span>
            </div>
          )}
          <div className="bg-[#14120E] border border-white/10 rounded-2xl p-4">
            <div className="flex justify-between text-xs text-amber-200/50 uppercase tracking-wide mb-1">
              <span>{ex?.tpl.hold ? t.time : t.reps}</span><span>{t.formScore}</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="font-display text-4xl font-bold tabular-nums">{ex?.tpl.hold ? secs : reps}<span className="text-base text-amber-200/50">/{ex?.tpl.hold ? 30 : target}</span></span>
              <span className={`font-display text-4xl font-bold tabular-nums ${score >= 80 ? "text-emerald-400" : score >= 50 ? "text-amber-400" : "text-rose-400"}`}>{score}</span>
            </div>
            <div className="mt-3 h-2 rounded-full bg-amber-400/10 overflow-hidden">
              <div className={`h-full transition-all duration-300 ${score >= 80 ? "bg-emerald-400" : score >= 50 ? "bg-amber-400" : "bg-rose-400"}`} style={{ width: `${score}%` }} />
            </div>
          </div>
          <div className={`rounded-2xl border p-4 ${toneCls}`}>
            <p className="text-xs uppercase tracking-wide opacity-70 mb-1">{t.feedback}</p>
            <p className="text-sm font-semibold">{fb.text}</p>
          </div>
          {ex && fstepsUI.length > 0 && (
            <div className="bg-[#14120E] border border-white/10 rounded-2xl p-4">
              <p className="text-xs uppercase tracking-wide text-amber-200/50 mb-2">{t.formCheck}</p>
              {stepUI.lap && <p className="mb-2 text-xs font-semibold text-emerald-400">{t.stepDoneAll}</p>}
              <ol className="space-y-2">
                {fstepsUI.map((s, i) => {
                  const done = stepUI.done[i];
                  const cur = i === stepUI.idx;
                  const passed = done || (cur && stepUI.pass);
                  return (
                    <li key={i} className={`flex gap-2.5 text-sm leading-snug ${done ? "text-emerald-300" : cur ? "text-amber-200" : "text-stone-500"}`}>
                      <span className={`shrink-0 w-5 h-5 rounded-full border text-[11px] font-bold flex items-center justify-center mt-0.5 ${
                        passed ? "bg-emerald-500/15 border-emerald-400/50 text-emerald-300"
                        : cur && (status === "live" || status === "sim") ? "bg-rose-500/10 border-rose-400/40 text-rose-400"
                        : cur ? "bg-amber-400/10 border-amber-300/50 text-amber-300"
                        : "bg-white/[0.03] border-white/15 text-stone-600"}`}>
                        {passed ? "✓" : cur && (status === "live" || status === "sim") ? "✗" : i + 1}
                      </span>
                      <span className="min-w-0">
                        {langState === "bn" ? s.bn : s.en}
                        {s.hold ? <span className="ml-1.5 text-[10px] text-amber-300/60">· {s.hold}{t.stepHoldS}</span> : null}
                        {cur && s.hold && !passed ? (
                          <span className="block mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
                            <span className="block h-full bg-amber-400/80 transition-all duration-150" style={{ width: `${Math.round((stepUI.prog || 0) * 100)}%` }} />
                          </span>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          )}
          <div className="bg-[#14120E] border border-white/10 rounded-2xl p-4">
            <p className="text-xs uppercase tracking-wide text-amber-200/50 mb-2">{t.repLog}</p>
            {log.length === 0 ? <p className="text-sm text-amber-200/50">{t.noReps}</p> : (
              <ul className="space-y-1.5 max-h-48 overflow-auto">
                {log.map((l) => (
                  <li key={l.n} className="flex gap-2 text-sm">
                    <span className={`font-bold tabular-nums ${l.ok ? "text-emerald-400" : "text-rose-400"}`}>#{l.n}</span>
                    <span className={l.ok ? "text-stone-400" : "text-stone-300"}>{l.note}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
      <p className="text-xs text-amber-200/50 text-center max-w-xl mx-auto px-4">{t.disclaimer}{status === "sim" ? " · " + t.modelFail : ""}</p>
      <footer className="pb-6 pt-3 text-center">
        <p className="font-display text-xs tracking-wide text-amber-200/40">Made by <span className="text-amber-300/80">FormCoach</span> · 2026 · v2.8</p>
      </footer>
      {detail && <ExDetail ex={detail} t={t} lang={langState} onClose={() => setDetail(null)} onStart={openExercise} />}
    </div>
  );
}
```

### src/main.tsx

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### src/index.css

```css
@import "tailwindcss";

html {
  -webkit-tap-highlight-color: transparent;
}
body {
  margin: 0;
  font-family: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, "Noto Sans Bengali", sans-serif;
  background:
    radial-gradient(1400px 950px at 88% -18%, rgba(217, 119, 6, 0.34), transparent 64%),
    radial-gradient(1150px 850px at 2% 118%, rgba(194, 65, 12, 0.26), transparent 60%),
    radial-gradient(950px 720px at 50% 42%, rgba(146, 64, 14, 0.15), transparent 66%),
    #000000;
  background-attachment: fixed;
  color: #fafaf9;
}
.font-display {
  font-family: "Playfair Display", Georgia, "Times New Roman", serif;
}
```

### index.html

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#000000" />
    <title>FormCoach — Real-time form correction</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### package.json

```json
{
  "name": "formcoach",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.4",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "@vitejs/plugin-react": "^4.3.4",
    "tailwindcss": "^4.1.4",
    "typescript": "~5.6.3",
    "vite": "^5.4.11"
  }
}
```

### vite.config.ts

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
```

### tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": false,
    "noUnusedParameters": false,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```
