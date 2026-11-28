import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";

/* ============================================================
   i18n — English & Bangla
   ============================================================ */
const STR = {
  en: {
    tagline: "Real-time form correction from your phone camera",
    liveDemo: "Trainer view", app: "Workout", lang: "বাংলা",
    start: "Start", pause: "Pause", resume: "Resume", reset: "Reset", finish: "Finish", back: "Back",
    reps: "Reps", formScore: "Form score", feedback: "Live feedback", depth: "Range", time: "Time",
    searchPh: "Search 100+ exercises...", all: "All", hold: "Hold (s)",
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
    feat2T: "100+ exercises", feat2S: "Squats to yoga poses, each with its own detection rules.",
    feat3T: "Bangla + English", feat3S: "Full interface and spoken cues in both languages.",
    noSignup: "No signup · Runs in your browser",
    details: "Details", about: "About this exercise", howTo: "How to do it", muscles: "Muscles worked",
    level: "Level", close: "Close", startSet: "Start set", tapHint: "Tap any exercise to see how it's done",
    lvl1: "Beginner", lvl2: "Intermediate", lvl3: "Advanced",
  },
  bn: {
    tagline: "ফোনের ক্যামেরা দিয়ে সরাসরি ফর্ম সংশোধন",
    liveDemo: "ট্রেইনার ভিউ", app: "ওয়ার্কআউট", lang: "English",
    start: "শুরু", pause: "বিরতি", resume: "চালু", reset: "রিসেট", finish: "শেষ", back: "পেছনে",
    reps: "রেপ", formScore: "ফর্ম স্কোর", feedback: "সরাসরি প্রতিক্রিয়া", depth: "রেঞ্জ", time: "সময়",
    searchPh: "১০০+ ব্যায়াম খুঁজুন...", all: "সব", hold: "ধরে রাখুন (সে)",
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
    feat2T: "১০০+ ব্যায়াম", feat2S: "স্কোয়াট থেকে যোগ — প্রতিটির নিজস্ব ডিটেকশন নিয়ম।",
    feat3T: "বাংলা + English", feat3S: "পুরো ইন্টারফেস ও কণ্ঠস্বর দুই ভাষাতেই।",
    noSignup: "সাইনআপ লাগবে না · ব্রাউজারেই চলে",
    details: "বিস্তারিত", about: "এই ব্যায়াম সম্পর্কে", howTo: "কীভাবে করবেন", muscles: "যেসব পেশি কাজ করে",
    level: "লেভেল", close: "বন্ধ", startSet: "সেট শুরু করুন", tapHint: "বিস্তারিত দেখতে যেকোনো ব্যায়ামে চাপ দিন",
    lvl1: "সহজ", lvl2: "মাঝারি", lvl3: "কঠিন",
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
];

/* ============================================================
   Figures — gradient-shaded 3D-look human rigs; every template
   performs its own exercise motion, per-exercise variety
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

const FIG_CSS = `
.fc-body,.fc-body2,.fc-torso,.fc-thigh,.fc-shin,.fc-uarm,.fc-farm,.fc-thighB,.fc-shinB,.fc-uarmB,.fc-farmB,.fc-shadow,.fc-foot{transform-box:view-box}
@keyframes fcDrop{from{transform:translateY(0)}to{transform:translateY(8px)}}
@keyframes fcDrop2{from{transform:translateY(0)}to{transform:translateY(5px)}}
@keyframes fcHop{from{transform:translateY(0)}to{transform:translateY(-4px)}}
@keyframes fcBreath{from{transform:translateY(0)}to{transform:translateY(2.5px)}}
@keyframes fcSway{from{transform:rotate(0deg)}to{transform:rotate(2.5deg)}}
@keyframes fcShadowIn{from{transform:scaleX(1)}to{transform:scaleX(.84)}}
@keyframes fcShadowIn2{from{transform:scaleX(1)}to{transform:scaleX(.92)}}
@keyframes fcShadowOut{from{transform:scaleX(1)}to{transform:scaleX(.96)}}
@keyframes fcTorsoS1{from{transform:rotate(0)}to{transform:rotate(34deg)}}
@keyframes fcThighS1{from{transform:rotate(0)}to{transform:rotate(-78deg)}}
@keyframes fcShinS1{from{transform:rotate(0)}to{transform:rotate(84deg)}}
@keyframes fcUarmS1{from{transform:rotate(0)}to{transform:rotate(-55deg)}}
@keyframes fcFarmS1{from{transform:rotate(0)}to{transform:rotate(-25deg)}}
@keyframes fcTorsoS2{from{transform:rotate(0)}to{transform:rotate(20deg)}}
@keyframes fcThighS2{from{transform:rotate(0)}to{transform:rotate(-52deg)}}
@keyframes fcShinS2{from{transform:rotate(0)}to{transform:rotate(58deg)}}
@keyframes fcUarmS2{from{transform:rotate(0)}to{transform:rotate(-35deg)}}
@keyframes fcTorsoS3{from{transform:rotate(0)}to{transform:rotate(10deg)}}
@keyframes fcThighS3{from{transform:rotate(0)}to{transform:rotate(-26deg)}}
@keyframes fcShinS3{from{transform:rotate(0)}to{transform:rotate(30deg)}}
@keyframes fcUarmS3{from{transform:rotate(0)}to{transform:rotate(-18deg)}}
@keyframes fcTorsoL1{from{transform:rotate(0)}to{transform:rotate(8deg)}}
@keyframes fcThighL1{from{transform:rotate(0)}to{transform:rotate(-56deg)}}
@keyframes fcShinL1{from{transform:rotate(0)}to{transform:rotate(62deg)}}
@keyframes fcThighLB1{from{transform:rotate(0)}to{transform:rotate(26deg)}}
@keyframes fcShinLB1{from{transform:rotate(0)}to{transform:rotate(24deg)}}
@keyframes fcUarmL1{from{transform:rotate(0)}to{transform:rotate(-30deg)}}
@keyframes fcFarmL1{from{transform:rotate(0)}to{transform:rotate(-24deg)}}
@keyframes fcTorsoL2{from{transform:rotate(0)}to{transform:rotate(12deg)}}
@keyframes fcThighL2{from{transform:rotate(0)}to{transform:rotate(-40deg)}}
@keyframes fcShinL2{from{transform:rotate(0)}to{transform:rotate(44deg)}}
@keyframes fcThighLB2{from{transform:rotate(0)}to{transform:rotate(58deg)}}
@keyframes fcShinLB2{from{transform:rotate(0)}to{transform:rotate(60deg)}}
@keyframes fcTorsoH1{from{transform:rotate(0)}to{transform:rotate(56deg)}}
@keyframes fcUarmH1{from{transform:rotate(0)}to{transform:rotate(-56deg)}}
@keyframes fcFarmH1{from{transform:rotate(0)}to{transform:rotate(-6deg)}}
@keyframes fcTorsoH2{from{transform:rotate(0)}to{transform:rotate(38deg)}}
@keyframes fcThighH2{from{transform:rotate(0)}to{transform:rotate(-14deg)}}
@keyframes fcShinH2{from{transform:rotate(0)}to{transform:rotate(16deg)}}
@keyframes fcUarmH2{from{transform:rotate(0)}to{transform:rotate(-38deg)}}
@keyframes fcBodyP{from{transform:rotate(0) translateY(0)}to{transform:rotate(-5deg) translateY(2px)}}
@keyframes fcUarmP{from{transform:rotate(0)}to{transform:rotate(14deg)}}
@keyframes fcFarmP{from{transform:rotate(0)}to{transform:rotate(-18deg)}}
@keyframes fcUarmPr{from{transform:rotate(0)}to{transform:rotate(-158deg)}}
@keyframes fcFarmPr{from{transform:rotate(0)}to{transform:rotate(-14deg)}}
@keyframes fcTorsoR{from{transform:rotate(0)}to{transform:rotate(45deg)}}
@keyframes fcThighR{from{transform:rotate(0)}to{transform:rotate(-8deg)}}
@keyframes fcShinR{from{transform:rotate(0)}to{transform:rotate(10deg)}}
@keyframes fcUarmR{from{transform:rotate(0)}to{transform:rotate(-28deg)}}
@keyframes fcFarmR{from{transform:rotate(0)}to{transform:rotate(-68deg)}}
@keyframes fcUarmLa{from{transform:rotate(0)}to{transform:rotate(-88deg)}}
@keyframes fcFarmLa{from{transform:rotate(0)}to{transform:rotate(-4deg)}}
@keyframes fcUarmC{from{transform:rotate(0)}to{transform:rotate(-6deg)}}
@keyframes fcFarmC{from{transform:rotate(0)}to{transform:rotate(-122deg)}}
@keyframes fcTorsoBr{from{transform:rotate(0)}to{transform:rotate(-11deg)}}
@keyframes fcThighBr{from{transform:rotate(0)}to{transform:rotate(-16deg)}}
@keyframes fcThighC{from{transform:rotate(0)}to{transform:rotate(-38deg)}}
@keyframes fcShinC{from{transform:rotate(0)}to{transform:rotate(30deg)}}
@keyframes fcCalf{from{transform:translateY(0)}to{transform:translateY(-3px)}}
@keyframes fcFootC{from{transform:rotate(0)}to{transform:rotate(-26deg)}}
@keyframes fcUarmJ{from{transform:rotate(0)}to{transform:rotate(148deg)}}
@keyframes fcUarmJR{from{transform:rotate(0)}to{transform:rotate(-148deg)}}
@keyframes fcThighJ{from{transform:rotate(0)}to{transform:rotate(13deg)}}
@keyframes fcThighJR{from{transform:rotate(0)}to{transform:rotate(-13deg)}}
@keyframes fcUarmK{from{transform:rotate(0)}to{transform:rotate(55deg)}}
@keyframes fcUarmKR{from{transform:rotate(0)}to{transform:rotate(-55deg)}}
@keyframes fcThighK{from{transform:rotate(0)}to{transform:rotate(-46deg)}}
@keyframes fcThighKR{from{transform:rotate(0)}to{transform:rotate(-8deg)}}
.fxr g{animation-delay:var(--fcd,0s)!important}
.fx-squat1 .fc-body{animation:fcDrop 2s ease-in-out infinite alternate}
.fx-squat1 .fc-shadow{animation:fcShadowIn 2s ease-in-out infinite alternate}
.fx-squat1 .fc-torso{animation:fcTorsoS1 2s ease-in-out infinite alternate}
.fx-squat1 .fc-thigh,.fx-squat1 .fc-thighB{animation:fcThighS1 2s ease-in-out infinite alternate}
.fx-squat1 .fc-shin,.fx-squat1 .fc-shinB{animation:fcShinS1 2s ease-in-out infinite alternate}
.fx-squat1 .fc-uarm,.fx-squat1 .fc-uarmB{animation:fcUarmS1 2s ease-in-out infinite alternate}
.fx-squat1 .fc-farm,.fx-squat1 .fc-farmB{animation:fcFarmS1 2s ease-in-out infinite alternate}
.fx-squat2 .fc-body{animation:fcDrop2 1.7s ease-in-out infinite alternate}
.fx-squat2 .fc-shadow{animation:fcShadowIn2 1.7s ease-in-out infinite alternate}
.fx-squat2 .fc-torso{animation:fcTorsoS2 1.7s ease-in-out infinite alternate}
.fx-squat2 .fc-thigh,.fx-squat2 .fc-thighB{animation:fcThighS2 1.7s ease-in-out infinite alternate}
.fx-squat2 .fc-shin,.fx-squat2 .fc-shinB{animation:fcShinS2 1.7s ease-in-out infinite alternate}
.fx-squat2 .fc-uarm,.fx-squat2 .fc-uarmB{animation:fcUarmS2 1.7s ease-in-out infinite alternate}
.fx-squat3 .fc-body{animation:fcDrop2 1.2s ease-in-out infinite alternate}
.fx-squat3 .fc-shadow{animation:fcShadowIn2 1.2s ease-in-out infinite alternate}
.fx-squat3 .fc-torso{animation:fcTorsoS3 1.2s ease-in-out infinite alternate}
.fx-squat3 .fc-thigh,.fx-squat3 .fc-thighB{animation:fcThighS3 1.2s ease-in-out infinite alternate}
.fx-squat3 .fc-shin,.fx-squat3 .fc-shinB{animation:fcShinS3 1.2s ease-in-out infinite alternate}
.fx-squat3 .fc-uarm,.fx-squat3 .fc-uarmB{animation:fcUarmS3 1.2s ease-in-out infinite alternate}
.fx-lunge1 .fc-body{animation:fcDrop 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-shadow{animation:fcShadowIn 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-torso{animation:fcTorsoL1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-thigh{animation:fcThighL1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-shin{animation:fcShinL1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-thighB{animation:fcThighLB1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-shinB{animation:fcShinLB1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-uarm,.fx-lunge1 .fc-uarmB{animation:fcUarmL1 2.1s ease-in-out infinite alternate}
.fx-lunge1 .fc-farm,.fx-lunge1 .fc-farmB{animation:fcFarmL1 2.1s ease-in-out infinite alternate}
.fx-lunge2 .fc-body{animation:fcDrop2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-shadow{animation:fcShadowIn2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-torso{animation:fcTorsoL2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-thigh{animation:fcThighL2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-shin{animation:fcShinL2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-thighB{animation:fcThighLB2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-shinB{animation:fcShinLB2 1.9s ease-in-out infinite alternate}
.fx-lunge2 .fc-uarm,.fx-lunge2 .fc-uarmB{animation:fcUarmL1 1.9s ease-in-out infinite alternate}
.fx-hinge1 .fc-torso{animation:fcTorsoH1 2.3s ease-in-out infinite alternate}
.fx-hinge1 .fc-thigh,.fx-hinge1 .fc-thighB{animation:fcThighR 2.3s ease-in-out infinite alternate}
.fx-hinge1 .fc-shin,.fx-hinge1 .fc-shinB{animation:fcShinR 2.3s ease-in-out infinite alternate}
.fx-hinge1 .fc-uarm,.fx-hinge1 .fc-uarmB{animation:fcUarmH1 2.3s ease-in-out infinite alternate}
.fx-hinge1 .fc-farm,.fx-hinge1 .fc-farmB{animation:fcFarmH1 2.3s ease-in-out infinite alternate}
.fx-hinge2 .fc-torso{animation:fcTorsoH2 2.1s ease-in-out infinite alternate}
.fx-hinge2 .fc-thigh,.fx-hinge2 .fc-thighB{animation:fcThighH2 2.1s ease-in-out infinite alternate}
.fx-hinge2 .fc-shin,.fx-hinge2 .fc-shinB{animation:fcShinH2 2.1s ease-in-out infinite alternate}
.fx-hinge2 .fc-uarm,.fx-hinge2 .fc-uarmB{animation:fcUarmH2 2.1s ease-in-out infinite alternate}
.fx-pushup .fc-body2{animation:fcBodyP 1.7s ease-in-out infinite alternate;transform-origin:96px 86px}
.fx-pushup .fc-shadow{animation:fcShadowIn2 1.7s ease-in-out infinite alternate}
.fx-pushup .fc-uarm{animation:fcUarmP 1.7s ease-in-out infinite alternate}
.fx-pushup .fc-farm{animation:fcFarmP 1.7s ease-in-out infinite alternate}
.fx-press .fc-body{animation:fcHop 1.8s ease-in-out infinite alternate}
.fx-press .fc-shadow{animation:fcShadowOut 1.8s ease-in-out infinite alternate}
.fx-press .fc-uarm,.fx-press .fc-uarmB{animation:fcUarmPr 1.8s ease-in-out infinite alternate}
.fx-press .fc-farm,.fx-press .fc-farmB{animation:fcFarmPr 1.8s ease-in-out infinite alternate}
.fx-row .fc-torso{animation:fcTorsoR 1.8s ease-in-out infinite alternate}
.fx-row .fc-thigh,.fx-row .fc-thighB{animation:fcThighR 1.8s ease-in-out infinite alternate}
.fx-row .fc-shin,.fx-row .fc-shinB{animation:fcShinR 1.8s ease-in-out infinite alternate}
.fx-row .fc-uarm,.fx-row .fc-uarmB{animation:fcUarmR 1.8s ease-in-out infinite alternate}
.fx-row .fc-farm,.fx-row .fc-farmB{animation:fcFarmR 1.8s ease-in-out infinite alternate}
.fx-lateral .fc-uarm,.fx-lateral .fc-uarmB{animation:fcUarmLa 1.9s ease-in-out infinite alternate}
.fx-lateral .fc-farm,.fx-lateral .fc-farmB{animation:fcFarmLa 1.9s ease-in-out infinite alternate}
.fx-curl .fc-uarm,.fx-curl .fc-uarmB{animation:fcUarmC 1.4s ease-in-out infinite alternate}
.fx-curl .fc-farm,.fx-curl .fc-farmB{animation:fcFarmC 1.4s ease-in-out infinite alternate}
.fx-bridge .fc-torso{animation:fcTorsoBr 1.9s ease-in-out infinite alternate;transform-origin:40px 80px}
.fx-bridge .fc-thigh{animation:fcThighBr 1.9s ease-in-out infinite alternate}
.fx-bridge .fc-shadow{animation:fcShadowIn2 1.9s ease-in-out infinite alternate}
.fx-coreh .fc-body2{animation:fcBreath 2.2s ease-in-out infinite alternate;transform-origin:96px 86px}
.fx-coreh .fc-shadow{animation:fcShadowIn2 2.2s ease-in-out infinite alternate}
.fx-planklow .fc-body2{animation:fcBreath .8s ease-in-out infinite alternate;transform-origin:96px 86px}
.fx-planklow .fc-thigh{animation:fcThighC .8s ease-in-out infinite alternate}
.fx-planklow .fc-shin{animation:fcShinC .8s ease-in-out infinite alternate}
.fx-planklow .fc-thighB{animation:fcThighC .8s ease-in-out infinite alternate;animation-delay:calc(var(--fcd,0s) - .4s)!important}
.fx-planklow .fc-shinB{animation:fcShinC .8s ease-in-out infinite alternate;animation-delay:calc(var(--fcd,0s) - .4s)!important}
.fx-stretch1 .fc-torso{animation:fcSway 2.8s ease-in-out infinite alternate}
.fx-stretch1 .fc-body{animation:fcBreath 2.8s ease-in-out infinite alternate}
.fx-stretch2 .fc-torso{animation:fcTorsoS2 2.6s ease-in-out infinite alternate}
.fx-stretch2 .fc-uarm,.fx-stretch2 .fc-uarmB{animation:fcUarmS2 2.6s ease-in-out infinite alternate}
.fx-calf .fc-body{animation:fcCalf 1.6s ease-in-out infinite alternate}
.fx-calf .fc-foot{animation:fcFootC 1.6s ease-in-out infinite alternate;transform-origin:52px 93px}
.fx-calf .fc-shadow{animation:fcShadowIn2 1.6s ease-in-out infinite alternate}
.fx-jack1 .fc-body{animation:fcHop .9s ease-in-out infinite alternate}
.fx-jack1 .fc-shadow{animation:fcShadowOut .9s ease-in-out infinite alternate}
.fx-jack1 .fc-uarm{animation:fcUarmJ .9s ease-in-out infinite alternate}
.fx-jack1 .fc-uarmB{animation:fcUarmJR .9s ease-in-out infinite alternate}
.fx-jack1 .fc-thigh{animation:fcThighJ .9s ease-in-out infinite alternate}
.fx-jack1 .fc-thighB{animation:fcThighJR .9s ease-in-out infinite alternate}
.fx-jack2 .fc-body{animation:fcBreath .75s ease-in-out infinite alternate}
.fx-jack2 .fc-uarm{animation:fcUarmK .75s ease-in-out infinite alternate}
.fx-jack2 .fc-uarmB{animation:fcUarmKR .75s ease-in-out infinite alternate}
.fx-jack2 .fc-thigh{animation:fcThighK .75s ease-in-out infinite alternate}
.fx-jack2 .fc-thighB{animation:fcThighKR .75s ease-in-out infinite alternate}
.fx-jack3 .fc-body{animation:fcBreath 1.3s ease-in-out infinite alternate}
.fx-jack3 .fc-uarm{animation:fcUarmK 1.3s ease-in-out infinite alternate}
.fx-jack3 .fc-uarmB{animation:fcUarmKR 1.3s ease-in-out infinite alternate}
.fx-jack3 .fc-thigh{animation:fcThighK 1.3s ease-in-out infinite alternate}
.fx-jack3 .fc-thighB{animation:fcThighKR 1.3s ease-in-out infinite alternate}
@media (prefers-reduced-motion:reduce){.fx-squat1 *,.fx-squat2 *,.fx-squat3 *,.fx-lunge1 *,.fx-lunge2 *,.fx-hinge1 *,.fx-hinge2 *,.fx-pushup *,.fx-press *,.fx-row *,.fx-lateral *,.fx-curl *,.fx-bridge *,.fx-coreh *,.fx-planklow *,.fx-stretch1 *,.fx-stretch2 *,.fx-calf *,.fx-jack1 *,.fx-jack2 *,.fx-jack3 *{animation:none!important}}
`;

type FC = { shirt: string; pants: string; skin: string; skinD: string; pantsD: string; hair: string };
const PALS: FC[] = [
  { shirt: "#0ea5e9", pants: "#2b3a55", skin: "#f2b48c", skinD: "#d3936c", pantsD: "#1f2b40", hair: "#2f2723" },
  { shirt: "#f43f5e", pants: "#232c3b", skin: "#c98d5f", skinD: "#a97046", pantsD: "#171e29", hair: "#171310" },
  { shirt: "#10b981", pants: "#334155", skin: "#8d5a33", skinD: "#6f4526", pantsD: "#1f2b40", hair: "#171310" },
  { shirt: "#8b5cf6", pants: "#1e293b", skin: "#f2b48c", skinD: "#d3936c", pantsD: "#0f172a", hair: "#4a3423" },
  { shirt: "#f59e0b", pants: "#2b3a55", skin: "#e8a878", skinD: "#c08357", pantsD: "#1f2b40", hair: "#2f2723" },
  { shirt: "#f97316", pants: "#232c3b", skin: "#6b4423", skinD: "#54341c", pantsD: "#171e29", hair: "#0d0a08" },
  { shirt: "#06b6d4", pants: "#334155", skin: "#f2b48c", skinD: "#d3936c", pantsD: "#1f2b40", hair: "#6b4423" },
  { shirt: "#ec4899", pants: "#2b3a55", skin: "#c98d5f", skinD: "#a97046", pantsD: "#1f2b40", hair: "#171310" },
  { shirt: "#22c55e", pants: "#1e293b", skin: "#e8a878", skinD: "#c08357", pantsD: "#0f172a", hair: "#4a3423" },
  { shirt: "#6366f1", pants: "#232c3b", skin: "#8d5a33", skinD: "#6f4526", pantsD: "#171e29", hair: "#171310" },
];

function FigDefs({ uid, c }: { uid: string; c: FC }) {
  return (
    <defs>
      <linearGradient id={`tg${uid}`} gradientUnits="userSpaceOnUse" x1="47" y1="40" x2="65" y2="40">
        <stop offset="0" stopColor={shade(c.shirt, 0.35)} /><stop offset="0.5" stopColor={c.shirt} /><stop offset="1" stopColor={tint(c.shirt, 0.3)} />
      </linearGradient>
      <linearGradient id={`pg${uid}`} gradientUnits="userSpaceOnUse" x1="47" y1="64" x2="64" y2="64">
        <stop offset="0" stopColor={c.pantsD} /><stop offset="0.5" stopColor={c.pants} /><stop offset="1" stopColor={tint(c.pants, 0.22)} />
      </linearGradient>
      <linearGradient id={`sg${uid}`} gradientUnits="userSpaceOnUse" x1="50" y1="33" x2="66" y2="33">
        <stop offset="0" stopColor={c.skinD} /><stop offset="0.5" stopColor={c.skin} /><stop offset="1" stopColor={tint(c.skin, 0.3)} />
      </linearGradient>
      <radialGradient id={`hg${uid}`} cx="0.38" cy="0.35" r="0.85">
        <stop offset="0" stopColor={tint(c.skin, 0.3)} /><stop offset="0.7" stopColor={c.skin} /><stop offset="1" stopColor={c.skinD} />
      </radialGradient>
      <linearGradient id={`fh${uid}`} gradientUnits="userSpaceOnUse" x1="53" y1="10" x2="69" y2="16">
        <stop offset="0" stopColor={tint(c.hair, 0.4)} /><stop offset="0.6" stopColor={c.hair} /><stop offset="1" stopColor={shade(c.hair, 0.3)} />
      </linearGradient>
      <filter id={`bl${uid}`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.4" /></filter>
    </defs>
  );
}

function SideRig({ c, v = 0, mir = false, uid }: { c: FC; v?: number; mir?: boolean; uid: string }) {
  const armVar = v === 1 ? "rotate(40deg)" : v === 2 ? "rotate(-55deg)" : undefined;
  const wrap = (t?: string) => (t ? { transform: t, transformOrigin: "57px 26px", transformBox: "view-box" } as React.CSSProperties : undefined);
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="58" cy="99" rx="26" ry="3.4" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <g opacity="0.55">
            <g style={wrap(armVar)}>
              <g className="fc-uarmB" style={{ transformOrigin: "57px 26px" }}>
                <line x1="57" y1="26" x2="57" y2="40" stroke={c.skinD} strokeWidth="5.5" strokeLinecap="round" />
                <g className="fc-farmB" style={{ transformOrigin: "57px 40px" }}>
                  <line x1="57" y1="40" x2="57" y2="51" stroke={c.skinD} strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="57" cy="52" r="2.4" fill={c.skinD} />
                </g>
              </g>
            </g>
            <g className="fc-thighB" style={{ transformOrigin: "55px 54px" }}>
              <line x1="55" y1="54" x2="53" y2="74" stroke={c.pantsD} strokeWidth="9" strokeLinecap="round" />
              <g className="fc-shinB" style={{ transformOrigin: "53px 74px" }}>
                <line x1="53" y1="74" x2="53" y2="92" stroke={c.pantsD} strokeWidth="6.5" strokeLinecap="round" />
                <line x1="53" y1="92" x2="61" y2="95" stroke={c.pantsD} strokeWidth="4.5" strokeLinecap="round" />
              </g>
            </g>
          </g>
          <g className="fc-torso" style={{ transformOrigin: "55px 54px" }}>
            <line x1="55" y1="54" x2="57" y2="26" stroke={`url(#tg${uid})`} strokeWidth="13" strokeLinecap="round" />
            <path d="M 50.5 54 Q 49.5 40 52.5 27 L 55 26.5 Q 53.5 40 54.5 54 Z" fill="#000" opacity="0.14" />
            <path d="M 61 30 Q 62.5 40 60.5 52" stroke={tint(c.shirt, 0.45)} strokeWidth="1.6" fill="none" opacity="0.7" />
            <g style={wrap(armVar)}>
              <g className="fc-uarm" style={{ transformOrigin: "57px 26px" }}>
                <circle cx="57.5" cy="27" r="4" fill={`url(#sg${uid})`} />
                <line x1="57" y1="26" x2="57" y2="40" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
                <g className="fc-farm" style={{ transformOrigin: "57px 40px" }}>
                  <line x1="57" y1="40" x2="57" y2="51" stroke={`url(#sg${uid})`} strokeWidth="4.5" strokeLinecap="round" />
                  <circle cx="57" cy="52" r="2.4" fill={c.skin} />
                </g>
              </g>
            </g>
            <line x1="57" y1="26" x2="59.5" y2="21.5" stroke={c.skinD} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="61" cy="15.5" r="6.5" fill={`url(#hg${uid})`} />
            <path d="M 67.4 14.6 Q 69.4 15.4 68.7 17.4 Q 68 18.8 66.6 18.2" fill={c.skin} />
            <circle cx="63" cy="14.3" r="0.8" fill="#1c1917" />
            <circle cx="58.8" cy="15.8" r="1.2" fill={c.skinD} />
            <path d="M 54.5 15.5 A 6.5 6.5 0 0 1 67.5 15.5 Z" fill={`url(#fh${uid})`} />
            <path d="M 55 12.5 q 2.5 -3.2 5.5 -3.4" stroke={tint(c.hair, 0.4)} strokeWidth="1.1" fill="none" opacity="0.8" />
            <circle cx="54" cy="12.5" r="2.4" fill={c.hair} />
          </g>
          <g className="fc-thigh" style={{ transformOrigin: "55px 54px" }}>
            <line x1="55" y1="54" x2="53" y2="74" stroke={`url(#pg${uid})`} strokeWidth="9.5" strokeLinecap="round" />
            <g className="fc-shin" style={{ transformOrigin: "53px 74px" }}>
              <line x1="53" y1="74" x2="53" y2="92" stroke={`url(#pg${uid})`} strokeWidth="7" strokeLinecap="round" />
              <g className="fc-foot">
                <path d="M 52 91.5 L 60.5 91.5 Q 64.5 92.5 64 95.5 L 52 95.5 Z" fill="#e7e5e4" />
                <line x1="52" y1="95.5" x2="64" y2="95.5" stroke="#57534e" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

function FrontRig({ c, v = 0, mir = false, uid }: { c: FC; v?: number; mir?: boolean; uid: string }) {
  const armVar = v === 1 ? "rotate(70deg)" : undefined;
  const armVarB = v === 1 ? "rotate(-70deg)" : undefined;
  const thighVar = v === 2 ? "rotate(-18deg)" : undefined;
  const thighVarB = v === 2 ? "rotate(18deg)" : undefined;
  const wrap = (t?: string, ox = 0) => (t ? { transform: t, transformOrigin: `${ox}px 34px`, transformBox: "view-box" } as React.CSSProperties : undefined);
  const wrapT = (t?: string, ox = 0) => (t ? { transform: t, transformOrigin: `${ox}px 56px`, transformBox: "view-box" } as React.CSSProperties : undefined);
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="60" cy="99" rx="27" ry="3.4" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <g style={wrap(armVarB, 68)}>
            <g className="fc-uarmB" style={{ transformOrigin: "68px 34px" }}>
              <line x1="68" y1="34" x2="73" y2="46" stroke={c.skinD} strokeWidth="5.5" strokeLinecap="round" />
              <line x1="73" y1="46" x2="76" y2="56" stroke={c.skinD} strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </g>
          <g style={wrapT(thighVarB, 62)}>
            <g className="fc-thighB" style={{ transformOrigin: "62px 56px" }}>
              <line x1="62" y1="56" x2="68" y2="75" stroke={c.pantsD} strokeWidth="9" strokeLinecap="round" />
              <line x1="68" y1="75" x2="69" y2="92" stroke={c.pantsD} strokeWidth="6.5" strokeLinecap="round" />
              <line x1="69" y1="92" x2="76" y2="95" stroke={c.pantsD} strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </g>
          <line x1="60" y1="32" x2="60" y2="56" stroke={`url(#tg${uid})`} strokeWidth="14" strokeLinecap="round" />
          <path d="M 55.5 34 Q 55.5 45 56 55 L 60 55 Q 59.5 44 59.5 34 Z" fill="#000" opacity="0.12" />
          <circle cx="60" cy="21.5" r="6.5" fill={`url(#hg${uid})`} />
          <circle cx="57.4" cy="21" r="0.8" fill="#1c1917" />
          <circle cx="62.6" cy="21" r="0.8" fill="#1c1917" />
          <path d="M 57 24.5 Q 60 26 63 24.5" stroke={shade(c.skin, 0.3)} strokeWidth="0.9" fill="none" />
          <path d="M 53.5 21.5 A 6.5 6.5 0 0 1 66.5 21.5 Z" fill={`url(#fh${uid})`} />
          <path d="M 55 17.5 q 2.5 -2.6 5 -2.8" stroke={tint(c.hair, 0.4)} strokeWidth="1.1" fill="none" opacity="0.8" />
          <g style={wrap(armVar, 52)}>
            <g className="fc-uarm" style={{ transformOrigin: "52px 34px" }}>
              <circle cx="52.5" cy="35" r="4" fill={`url(#sg${uid})`} />
              <line x1="52" y1="34" x2="47" y2="46" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
              <line x1="47" y1="46" x2="44" y2="56" stroke={`url(#sg${uid})`} strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="43.5" cy="57" r="2.4" fill={c.skin} />
            </g>
          </g>
          <g style={wrapT(thighVar, 58)}>
            <g className="fc-thigh" style={{ transformOrigin: "58px 56px" }}>
              <line x1="58" y1="56" x2="52" y2="75" stroke={`url(#pg${uid})`} strokeWidth="9.5" strokeLinecap="round" />
              <line x1="52" y1="75" x2="51" y2="92" stroke={`url(#pg${uid})`} strokeWidth="7" strokeLinecap="round" />
              <g className="fc-foot">
                <path d="M 48 91.5 L 56 91.5 Q 59.5 92.5 59 95.5 L 47 95.5 Z" fill="#e7e5e4" />
                <line x1="47" y1="95.5" x2="59" y2="95.5" stroke="#57534e" strokeWidth="1.4" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

function PushPose({ c, mir = false, uid }: { c: FC; mir?: boolean; uid: string }) {
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="66" cy="98" rx="32" ry="3.2" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <line x1="45" y1="66" x2="45" y2="82" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
          <g className="fc-farm" style={{ transformOrigin: "45px 82px" }}>
            <line x1="45" y1="82" x2="49" y2="94" stroke={`url(#sg${uid})`} strokeWidth="4.5" strokeLinecap="round" />
          </g>
          <g className="fc-body2">
            <line x1="45" y1="66" x2="74" y2="70" stroke={`url(#tg${uid})`} strokeWidth="12" strokeLinecap="round" />
            <path d="M 47 70 Q 60 69.5 73 71.5" stroke={tint(c.shirt, 0.4)} strokeWidth="1.5" fill="none" opacity="0.6" />
            <line x1="74" y1="70" x2="87" y2="77" stroke={`url(#pg${uid})`} strokeWidth="9" strokeLinecap="round" />
            <line x1="87" y1="77" x2="98" y2="85" stroke={`url(#pg${uid})`} strokeWidth="6.5" strokeLinecap="round" />
            <line x1="98" y1="85" x2="105" y2="88" stroke="#e7e5e4" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="36" cy="60" r="6.5" fill={`url(#hg${uid})`} />
            <path d="M 29.8 58.4 Q 28 60.4 29.6 62.4" fill={c.skin} />
            <circle cx="34.5" cy="59" r="0.8" fill="#1c1917" />
            <path d="M 29.5 60 A 6.5 6.5 0 0 1 42.5 60 Z" fill={`url(#fh${uid})`} />
            <line x1="41.5" y1="63" x2="45" y2="66" stroke={c.skinD} strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </svg>
  );
}

function CorePose({ c, v = 0, mir = false, uid }: { c: FC; v?: number; mir?: boolean; uid: string }) {
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="66" cy="98" rx="32" ry="3.2" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <g className="fc-thighB" style={{ transformOrigin: "74px 72px" }}>
            <line x1="74" y1="72" x2="86" y2="84" stroke={c.pantsD} strokeWidth="9" strokeLinecap="round" />
            <g className="fc-shinB" style={{ transformOrigin: "86px 84px" }}>
              <line x1="86" y1="84" x2="97" y2="88" stroke={c.pantsD} strokeWidth="6.5" strokeLinecap="round" />
            </g>
          </g>
          <g className="fc-body2">
            <line x1="44" y1="68" x2="74" y2="71" stroke={`url(#tg${uid})`} strokeWidth="12" strokeLinecap="round" />
            <path d="M 46 72 Q 60 70.5 73 72.5" stroke={tint(c.shirt, 0.4)} strokeWidth="1.5" fill="none" opacity="0.6" />
            <circle cx="35.5" cy="62" r="6" fill={`url(#hg${uid})`} />
            <path d="M 29.6 60.4 Q 27.8 62.4 29.4 64.4" fill={c.skin} />
            <circle cx="34" cy="61" r="0.8" fill="#1c1917" />
            <path d="M 29.5 62 A 6 6 0 0 1 41.5 62 Z" fill={`url(#fh${uid})`} />
            <line x1="41" y1="66" x2="44" y2="68" stroke={c.skinD} strokeWidth="4" strokeLinecap="round" />
            <line x1="46" y1="68" x2="46" y2="85" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
            <line x1="46" y1="85" x2="60" y2="89" stroke={`url(#sg${uid})`} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="61" cy="89.5" r="2.2" fill={c.skin} />
          </g>
          <g className="fc-thigh" style={{ transformOrigin: "74px 72px" }}>
            <line x1="74" y1="72" x2="88" y2="83" stroke={`url(#pg${uid})`} strokeWidth="9.5" strokeLinecap="round" />
            <g className="fc-shin" style={{ transformOrigin: "88px 83px" }}>
              <line x1="88" y1="83" x2="99" y2="87" stroke={`url(#pg${uid})`} strokeWidth="7" strokeLinecap="round" />
              <line x1="99" y1="87" x2="106" y2="90" stroke="#e7e5e4" strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

function YogaPose({ c, v = 0, mir = false, uid }: { c: FC; v?: number; mir?: boolean; uid: string }) {
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="62" cy="98" rx="31" ry="3.2" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <line x1="46" y1="70" x2="36" y2="93" stroke={c.skinD} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="46" y1="70" x2="68" y2="46" stroke={`url(#tg${uid})`} strokeWidth="12" strokeLinecap="round" />
          <path d="M 48 66 Q 58 55 66 48" stroke={tint(c.shirt, 0.4)} strokeWidth="1.5" fill="none" opacity="0.6" />
          <line x1="68" y1="46" x2="80" y2="64" stroke={`url(#pg${uid})`} strokeWidth="9.5" strokeLinecap="round" />
          <line x1="80" y1="64" x2="93" y2="85" stroke={`url(#pg${uid})`} strokeWidth="7" strokeLinecap="round" />
          <g className="fc-foot">
            <path d="M 91 84 L 99 86 Q 102 87.5 101 90 L 90 89 Z" fill="#e7e5e4" />
          </g>
          {v === 2 && <line x1="68" y1="46" x2="62" y2="30" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />}
          {v === 2 && <circle cx="62" cy="28" r="2.4" fill={c.skin} />}
          <circle cx="46" cy="79" r="5.5" fill={`url(#hg${uid})`} />
          <path d="M 40.5 77.4 Q 38.8 79.4 40.4 81.4" fill={c.skin} />
          <circle cx="45" cy="78" r="0.7" fill="#1c1917" />
          <path d="M 40.5 79 A 5.5 5.5 0 0 1 51.5 79 Z" fill={`url(#fh${uid})`} />
          <line x1="49" y1="71" x2="39" y2="94" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="47" cy="80" r="5.5" fill={`url(#hg${uid})`} />
          <path d="M 41.5 78.4 Q 39.8 80.4 41.4 82.4" fill={c.skin} />
          <path d="M 41.5 80 A 5.5 5.5 0 0 1 52.5 80 Z" fill={`url(#fh${uid})`} />
          {v !== 2 && <line x1="52" y1="60" x2="42" y2="50" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />}
          {v !== 2 && <circle cx="41" cy="48" r="2.4" fill={c.skin} />}
        </g>
      </g>
    </svg>
  );
}

function BridgeRig({ c, mir = false, uid }: { c: FC; mir?: boolean; uid: string }) {
  return (
    <svg viewBox="0 0 120 110" className="h-24" aria-hidden="true">
      <FigDefs uid={uid} c={c} />
      <g transform={mir ? "translate(120,0) scale(-1,1)" : undefined}>
        <ellipse cx="66" cy="98" rx="32" ry="3.2" fill="#000" opacity="0.5" filter={`url(#bl${uid})`} />
        <g className="fc-body">
          <line x1="38" y1="80" x2="46" y2="78" stroke={`url(#sg${uid})`} strokeWidth="5.5" strokeLinecap="round" />
          <g className="fc-torso">
            <line x1="40" y1="80" x2="68" y2="74" stroke={`url(#tg${uid})`} strokeWidth="12" strokeLinecap="round" />
            <circle cx="32" cy="82" r="6" fill={`url(#hg${uid})`} />
            <path d="M 26.4 80.4 Q 24.8 82.4 26.4 84.4" fill={c.skin} />
            <circle cx="30.5" cy="81" r="0.7" fill="#1c1917" />
            <path d="M 26 82 A 6 6 0 0 1 38 82 Z" fill={`url(#fh${uid})`} />
          </g>
          <g className="fc-thigh" style={{ transformOrigin: "68px 74px" }}>
            <line x1="68" y1="74" x2="88" y2="62" stroke={`url(#pg${uid})`} strokeWidth="9.5" strokeLinecap="round" />
            <g className="fc-shin" style={{ transformOrigin: "88px 62px" }}>
              <line x1="88" y1="62" x2="97" y2="84" stroke={`url(#pg${uid})`} strokeWidth="7" strokeLinecap="round" />
              <line x1="97" y1="84" x2="105" y2="86" stroke="#e7e5e4" strokeWidth="4.5" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

const FXK: Record<string, string[]> = {
  squat: ["fx-squat1", "fx-squat2", "fx-squat3"],
  lunge: ["fx-lunge1", "fx-lunge2"],
  hinge: ["fx-hinge1", "fx-hinge2"],
  pushup: ["fx-pushup"],
  press: ["fx-press"],
  row: ["fx-row"],
  lateral: ["fx-lateral"],
  curl: ["fx-curl"],
  bridge: ["fx-bridge"],
  coreH: ["fx-coreh"],
  plankLow: ["fx-planklow"],
  stretch: ["fx-stretch1", "fx-stretch2"],
  calf: ["fx-calf"],
  jack: ["fx-jack1", "fx-jack2", "fx-jack3"],
};

function FigBody({ cat, id, tk }: { cat: string; id: number; tk: string }) {
  const c = PALS[id % PALS.length];
  const v = id % 3;
  const mir = id % 2 === 1;
  const uid = `f${id}`;
  if (tk === "pushup") return <PushPose c={c} mir={mir} uid={uid} />;
  if (tk === "coreH") return <CorePose c={c} mir={mir} uid={uid} />;
  if (tk === "plankLow") return <CorePose c={c} v={2} mir={mir} uid={uid} />;
  if (tk === "bridge") return <BridgeRig c={c} mir={mir} uid={uid} />;
  if (tk === "stretch") return <YogaPose c={c} v={v} mir={mir} uid={uid} />;
  if (tk === "jack") return <FrontRig c={c} v={v} mir={mir} uid={uid} />;
  return <SideRig c={c} v={v} mir={mir} uid={uid} />;
}

function ExFig({ ex, cls = "", big = false }: { ex: Exercise; cls?: string; big?: boolean }) {
  const classes = FXK[ex.tpl.key] ?? FXK.squat;
  return (
    <div
      className={`${classes[ex.id % classes.length]} fxr relative w-full ${big ? "h-44" : "h-24"} flex items-end justify-center overflow-hidden ${cls}`}
      style={{ "--fcd": `${(-(ex.id * 0.53) % 2.1).toFixed(2)}s` } as React.CSSProperties}
    >
      <div className={`relative ${big ? "scale-125 origin-bottom" : ""} pb-1`}>
        <FigBody cat={ex.cat} id={ex.id} tk={ex.tpl.key} />
      </div>
    </div>
  );
}

interface Exercise { id: number; name: string; nameBn: string; cat: string; tpl: Template; down: number; up: number; }
const EXERCISES: Exercise[] = EX_DEFS.map(([name, nameBn, cat, tpl, d, u], i) => ({
  id: i, name, nameBn, cat, tpl, down: d ?? tpl.down, up: u ?? tpl.up,
}));
const CATS = ["All", "Squat", "Lunge", "Hinge", "Push", "Press", "Pull", "Arms", "Core", "Yoga", "Cardio"];
const CATS_BN: Record<string, string> = { All: "সব", Squat: "স্কোয়াট", Lunge: "লাঞ্জ", Hinge: "হিঞ্জ", Push: "পুশ", Press: "প্রেস", Pull: "পুল", Arms: "হাত", Core: "কোর", Yoga: "যোগ", Cardio: "কার্ডিও" };

const ADJ = [
  { en: "your knees drift inward under fatigue — try a band above the knees", bn: "ক্লান্তিতে আপনার হাঁটু ভেতরে যায় — হাঁটুর ওপর ব্যান্ড ব্যবহার করে দেখুন" },
  { en: "slow the descent 2 seconds to build control", bn: "নিয়ন্ত্রণের জন্য ২ সেকেন্ড ধীরে নামুন" },
  { en: "film from the side next time for a cleaner angle read", bn: "পরের বার পাশ থেকে ফিল্ম করুন, কোণ ভালো পড়া যাবে" },
  { en: "keep 2 clean reps in the tank — stop before form breaks", bn: "ফর্ম ভাঙার আগেই থামুন, ২টি ভালো রেপ জমা রাখুন" },
  { en: "your range improved this session — keep the same depth next set", bn: "এই সেশনে রেঞ্জ বেড়েছে — পরের সেটে একই গভীরতা রাখুন" },
];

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
  const landmarker = await vision.PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task", delegate: "GPU" },
    runningMode: "VIDEO", numPoses: 1,
  });
  return landmarker;
}

/* ============================================================
   Exercise detail sheet
   ============================================================ */
function ExDetail({ ex, t, lang, onClose, onStart }: {
  ex: Exercise; t: (typeof STR)["en"]; lang: "en" | "bn"; onClose: () => void; onStart: (e: Exercise) => void;
}) {
  const info = ex.tpl.info;
  const lvlName = info.lvl === 1 ? t.lvl1 : info.lvl === 2 ? t.lvl2 : t.lvl3;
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
          className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-[#14120E]/[0.04] border border-amber-300/30 text-stone-300 hover:text-white hover:border-amber-300/30/60 flex items-center justify-center transition-colors">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <ExFig ex={ex} big />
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

export default function App() {
  const [langState, setLangState] = useState<"en" | "bn">("en");
  const t = STR[langState];
  const [view, setView] = useState<"landing" | "home" | "session" | "results">("landing");
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [ex, setEx] = useState<Exercise | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);
  const [reps, setReps] = useState(0);
  const [score, setScore] = useState(100);
  const [secs, setSecs] = useState(0);
  const [fb, setFb] = useState({ text: STR.en.ready, tone: "good" as "good" | "warn" | "bad" });
  const [status, setStatus] = useState<"idle" | "loading" | "live" | "sim" | "error">("idle");
  const [angle, setAngle] = useState(0);
  const [log, setLog] = useState<RepRec[]>([]);
  const [running, setRunning] = useState(false);
  const [target] = useState(10);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lmRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef(0);
  const stRef = useRef({ zone: 0 as 0 | 1 | 2, lastRepT: 0, started: false });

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
        await videoRef.current.play();
      }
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
    setRunning(false);
    setStatus("idle");
  }, []);

  useEffect(() => () => { streamRef.current?.getTracks().forEach((tr) => tr.stop()); }, []);

  useEffect(() => {
    if (status !== "live" && status !== "sim") return;
    let mounted = true;
    const tpl = ex!.tpl;
    const down = ex!.down, up = ex!.up;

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
        ? down + 20 + Math.sin(ph * Math.PI * 2) * 40
        : up - 15 + Math.sin(ph * Math.PI * 2) * 45;
      setAngle(Math.round(a));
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

  /* ================= LANDING ================= */
  if (view === "landing") {
    return (
      <div className="min-h-screen bg-[#0B0A08] text-stone-100 font-sans relative overflow-hidden">
        <style>{FIG_CSS}</style>
        <div className="absolute -top-32 -right-32 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-24 w-96 h-96 bg-amber-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/3 left-1/2 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <header className="relative max-w-5xl mx-auto px-4 py-5 flex items-center justify-between">
          <span className="font-display text-lg font-bold">Form<span className="text-amber-300">Coach</span></span>
          <LangBtn />
        </header>
        <main className="relative max-w-5xl mx-auto px-4 pb-16">
          <section className="text-center pt-10 pb-14">
            <span className="inline-block text-xs bg-purple-500/10 border border-amber-300/40 text-amber-300 rounded-full px-3 py-1 mb-6">{t.noSignup}</span>
            <h1 className="font-display text-3xl md:text-5xl font-extrabold tracking-tight leading-tight max-w-2xl mx-auto">
              {langState === "en" ? <>Your phone is now a<br /><span className="text-amber-300">personal form coach</span></> : <>আপনার ফোন এখন<br /><span className="text-amber-300">ব্যক্তিগত ফর্ম কোচ</span></>}
            </h1>
            <p className="text-stone-400 mt-5 max-w-xl mx-auto text-sm md:text-base leading-relaxed">{t.heroSub}</p>
            <button onClick={() => setView("home")}
              className="mt-8 bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold text-base px-10 py-3.5 rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]">
              {t.cta} →
            </button>
          </section>
          <section className="grid md:grid-cols-3 gap-4">
            {[[t.feat1T, t.feat1S, "M13 2L3 14h7l-1 8 10-12h-7l1-8z", "text-amber-400"],
              [t.feat2T, t.feat2S, "M4 6h16M4 12h16M4 18h10", "text-amber-300"],
              [t.feat3T, t.feat3S, "M5 8l-3 3 3 3M9 11h.01M13 11h.01M19 5a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h14z", "text-emerald-400"]].map(([ti, su, d, c]) => (
              <div key={ti} className="bg-[#14120E]/[0.04] border border-white/10 rounded-2xl p-5">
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
                  className="bg-[#14120E]/[0.04] border border-white/10 hover:border-amber-300/60 rounded-2xl overflow-hidden transition-all hover:-translate-y-0.5">
                  <ExFig ex={EXERCISES.find((e) => e.cat === c)!} />
                  <p className="text-xs text-amber-200/50 py-2 border-t border-white/10">{langState === "bn" ? CATS_BN[c] : c}</p>
                </button>
              ))}
            </div>
          </section>
          <p className="text-xs text-amber-200/50 text-center mt-12">{t.disclaimer}</p>
        </main>
        {detail && <ExDetail ex={detail} t={t} lang={langState} onClose={() => setDetail(null)} onStart={openExercise} />}
      </div>
    );
  }

  /* ================= HOME ================= */
  if (view === "home") {
    return (
      <div className="min-h-screen bg-[#0B0A08] text-stone-100 font-sans">
        <style>{FIG_CSS}</style>
        <header className="border-b border-white/10 bg-[#0B0A08]/90 backdrop-blur sticky top-0 z-10">
          <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
            <div>
              <button onClick={() => setView("landing")} className="text-left">
              <h1 className="font-display text-xl font-bold">Form<span className="text-amber-300">Coach</span></h1>
            </button>
              <p className="text-xs text-amber-200/50">{t.tagline}</p>
            </div>
            <LangBtn />
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-6">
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
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
          <p className="text-xs text-amber-200/50 mt-8 text-center">{t.disclaimer}</p>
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
      <div className="min-h-screen bg-[#0B0A08] text-stone-100 font-sans">
        <style>{FIG_CSS}</style>
        <main className="max-w-lg mx-auto px-4 py-10">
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
        </main>
      </div>
    );
  }

  /* ================= SESSION ================= */
  return (
    <div className="min-h-screen bg-[#0B0A08] text-stone-100 font-sans">
      <style>{FIG_CSS}</style>
      <header className="border-b border-white/10 sticky top-0 bg-[#0B0A08]/90 backdrop-blur z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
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
      <main className="max-w-5xl mx-auto px-4 py-5 grid md:grid-cols-5 gap-4">
        <div className="md:col-span-3">
          <div className="relative bg-[#14120E] border border-white/10 rounded-2xl overflow-hidden aspect-[4/3]">
            <video ref={videoRef} playsInline muted className={`absolute inset-0 w-full h-full object-cover ${status === "live" ? "" : "opacity-0"}`} style={{ transform: "scaleX(-1)" }} />
            <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${status === "live" ? "" : "hidden"}`} style={{ transform: "scaleX(-1)" }} />
            {status !== "live" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
                {ex && <div className="w-44 rounded-2xl overflow-hidden border border-white/10 shadow-lg shadow-amber-500/5"><ExFig ex={ex} /></div>}
                <p className="text-sm text-stone-400 max-w-xs">{status === "loading" ? t.modelLoad : status === "sim" ? t.modelFail : t.camHint}</p>
                {(status === "idle" || status === "error") && (
                  <button onClick={startCamera} className="bg-gradient-to-r from-amber-300 to-yellow-500 hover:from-amber-200 hover:to-yellow-400 text-black font-bold px-6 py-2.5 rounded-xl text-sm transition-colors">{t.startCam}</button>
                )}
                {status === "loading" && <div className="w-6 h-6 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />}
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
      <p className="text-xs text-amber-200/50 text-center pb-6 max-w-xl mx-auto px-4">{t.disclaimer}{status === "sim" ? " · " + t.modelFail : ""}</p>
      {detail && <ExDetail ex={detail} t={t} lang={langState} onClose={() => setDetail(null)} onStart={openExercise} />}
    </div>
  );
}
