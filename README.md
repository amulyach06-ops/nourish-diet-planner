# Nourish — Workday Diet & Weight Planner

[![Validate site](https://github.com/amulyach06-ops/nourish-diet-planner/actions/workflows/validate.yml/badge.svg)](https://github.com/amulyach06-ops/nourish-diet-planner/actions/workflows/validate.yml)
[![Build Android APK](https://github.com/amulyach06-ops/nourish-diet-planner/actions/workflows/android.yml/badge.svg)](https://github.com/amulyach06-ops/nourish-diet-planner/actions/workflows/android.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![GitHub Pages](https://img.shields.io/badge/site-live-blue.svg)](https://amulyach06-ops.github.io/nourish-diet-planner/)

A dependency-free web app built around a **9 AM – 7 PM working day**, designed for steady weight loss while managing **thyroid issues, pre-diabetes and vitamin deficiencies**.

**🚀 Live site: [amulyach06-ops.github.io/nourish-diet-planner](https://amulyach06-ops.github.io/nourish-diet-planner/)**

**📱 Android app:** built automatically by GitHub Actions. Download the latest `app-debug.apk` from [Releases](https://github.com/amulyach06-ops/nourish-diet-planner/releases) and install it on your phone (allow "install unknown apps" when prompted).

## How to open it

Double-click **`index.html`** — it opens in any modern browser (Chrome, Edge, Firefox, Safari). No installation, server, or internet connection needed.

## What's inside

| Tab | What it gives you |
| --- | --- |
| 📊 Dashboard | 86 kg → 60 kg progress, today's completion ring, estimated calorie & macro targets |
| 🗓️ Workday Routine | 15 timed activities: 6:15 AM warm water → 6:30 AM medicine → 7:15 AM breakfast → desk snacks → 12:30 PM lunch → 10-min walks → 7:20 PM workout → 8:15 PM dinner → 10:30 PM sleep. Tick them off; progress saves per day |
| 📖 Recipes | 10 detailed recipes with ingredients, step-by-step method, and thyroid / blood-sugar / vitamin notes |
| 🥗 Food Guide | 21 foods with *when to eat*, benefits, and thyroid + blood-sugar guidance |
| 🏋️ Workouts | 7-day strength + cardio + recovery split, with a low-energy fallback plan |
| 💚 Health Guide | Medication timing, thyroid do's/don'ts, pre-diabetes do's/don'ts, vitamin targets, tests to discuss |
| 📈 Progress | Weight log, trend chart with a goal line, milestones, recent entries |

## Why this schedule works for you

- **Breakfast at 7:15 AM** gives your thyroid medicine its required 30–60 minute empty-stomach window.
- **Fixed 10:45 AM and 3:30 PM desk snacks** prevent the vending-machine trips that derail weight loss and spike glucose.
- **10-minute walks after lunch and dinner** are the single most effective habit for pre-diabetes.
- **Exercise at 7:20 PM** fits after work; a 20-minute morning walk + 10-minute circuit is offered as a fallback on tired days.
- **Every meal pairs carbs with protein/fiber** to keep blood sugar flat, and includes iodine, selenium, iron, B12 or vitamin D sources.

## Your details

Click **⚙️ (Settings)** or **"Edit my details"** to enter your actual starting weight, goal, height, age, sex and activity level. The calorie target uses the Mifflin–St Jeor formula with a gentle 500 kcal deficit and updates immediately.

All data stays in your browser via `localStorage`. Nothing is uploaded. "Reset today" clears today's checkmarks; "Clear all" removes logged weights.

## Important medical note

This is a **wellness planning tool, not medical advice**. Thyroid disease, pre-diabetes and vitamin deficiencies all need medical supervision. Before following this plan:

- Confirm the calorie target, exercise intensity and any supplements with your endocrinologist or registered dietitian.
- Keep taking prescribed medicine exactly as directed — this app does not replace it.
- Get TSH / Free T3 / Free T4, HbA1c, 25-OH vitamin D, B12 and ferritin checked as your doctor advises.
- Aim for **0.5–1 kg per week** — 26 kg is roughly **6–12 months**.
- Stop and seek medical advice if you feel dizzy, unusually fatigued, or have chest discomfort.

## Android app

The `android/` folder is a native Android wrapper that bundles the same HTML, CSS and JavaScript inside a `WebView`. A tiny request interceptor serves the bundled assets on a secure `https://appassets.androidplatform.net` origin, so `localStorage` (checkmarks, weight entries, settings) persists between launches. It has no third-party runtime dependencies.

It is built entirely by GitHub Actions — no local Android SDK is required:

- Workflow: `.github/workflows/android.yml`
- Trigger: any push that changes `android/` or the workflow, plus manual **Run workflow**
- Output: `app-debug.apk` attached to a GitHub Release (`android-v1.0.<run-number>`) and uploaded as a workflow artifact

To build locally instead, open the `android/` folder in Android Studio and run `./gradlew assembleDebug`.

## Files

- `index.html` — page structure
- `styles.css` — responsive styling
- `app.js` — all content data and interactivity
- `android/` — native Android wrapper and Gradle project
- `.github/workflows/` — website validation and Android APK build pipelines
