# EduLoop

Learn the software life cycle with short lessons, exercises and reviews, in English or in Spanish. It’s free and works offline. The account is optional: it lets you pick up on another device where you left off.

**[Open EduLoop](https://bahamong.github.io/eduloop-app/)**

![The EduLoop track: ten modules around a velodrome](screenshots/track.png)

| The track at night | A lesson | An exercise | The progress |
|---|---|---|---|
| ![Track on a phone with the dark theme](screenshots/phone-track.png) | ![Lesson about design](screenshots/phone-lesson.png) | ![Multiple-choice question](screenshots/phone-exercise.png) | ![Points, right answers and streak](screenshots/phone-progress.png) |

The progress in the screenshots is an example.

## What it does

- **Ten modules and twenty lessons**: process, models, agility, requirements, design, construction, testing, deployment, maintenance and management. Each module has a basic level, an advanced level and an exam.
- **161 exercises of six types**: choose, order, match, fill in, classify and calculate. They work with a finger, a mouse or a keyboard.
- **English and Spanish**: the language is chosen in **Settings** and changes everything, from the lessons to the messages. You can change it halfway through an exam without losing your answers.
- **Spaced review**: what you miss comes back the next day, and then after 3, 7 and 16 days.
- **Points, lives and a streak**, without made-up rivals. Lives can be turned off.
- **A glossary** of 88 terms, each with a link to the lesson that explains it.
- **Easier reading**: light and dark themes, high contrast, text size, a font for dyslexia and reading aloud.
- **Your progress on all your devices**: with the same account, what you do on your phone shows up on your computer, and the other way round. If you were offline, it syncs when you’re back.
- **Offline** after the first visit. If you close it halfway through a practice or an exam, you resume where you were.

## How to get it

| Where | How |
|---|---|
| Browser | Open [bahamong.github.io/eduloop-app](https://bahamong.github.io/eduloop-app/). |
| Android | Download the APK file from [Releases](https://github.com/bahamong/eduloop-app/releases), open it and allow the installation. |
| iPhone and iPad | Open it in Safari, tap **Share** and then **Add to Home Screen**. It works on any iPhone, for free. [Steps](https://bahamong.github.io/eduloop-app/#/iphone) |
| iPhone with Expo Go | Open [Expo Go](https://apps.apple.com/app/expo-go/id982107779) with the Expo account that owns the project. Expo doesn’t let other accounts open it there. |
| Moodle or another learning platform | Upload the SCORM 1.2 package, in [English](https://bahamong.github.io/eduloop-app/eduloop-scorm-1.2-en.zip) or in [Spanish](https://bahamong.github.io/eduloop-app/eduloop-scorm-1.2.zip). It keeps each student’s progress and hands in the exam grade. |

## Your data

Without an account, your progress, name and photo stay on your device. To take them to another one, save them to a file from **Settings** and open it there.

If you create an account, your email, name, photo and progress are stored in Firebase, a Google service. Each person can only read their own ([rules](cloud/firestore.rules)), they aren’t used for ads or statistics, and the account can be deleted from the app itself, with everything it stores.

Another company also receives something in these cases: GitHub sees the IP address of whoever opens the page, like any website; Expo sees the one of whoever opens the app in Expo Go; and if the browser only has voices on the internet, the text of the lesson you choose to listen to goes through that service. The app tells you when that happens.

## Where the content comes from

The texts and the exercises were written for this course. Each lesson ends with its sources: SWEBOK, ISO/IEC standards, the Scrum Guide, the Agile Manifesto, ISTQB, DORA and the official reports of the real cases, among others. The whole list is in [`content/en/sources.yml`](content/en/sources.yml).

The figures in the exercises are examples to practice with. The minutes of each lesson are an estimate: 180 words per minute and half a minute per exercise.

## How to run it

You need [Node.js](https://nodejs.org) 24 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Builds the site in `dist/` |
| `npm run preview` | Shows the built site at `http://localhost:4173` |
| `npm run typecheck` | Checks the types |
| `npm run content` | Checks the lessons, exercises and sources, and that both languages match |
| `npm test` | Tests the rules: grading, lives, review, exams and saved data |
| `npm run test:browser` | Tests the app in a browser, with the site already built |
| `npm run test:account` | Tests the account and the syncing with a simulated Firebase on your computer. It needs Java 25 |
| `npm run size` | Fails if the site weighs more than allowed |
| `npm run scorm` | Creates the packages for learning platforms |
| `npm run screenshots` | Takes the screenshots of this page again |
| `npm run android` | Copies the site to the project in `android/` |
| `npm run iphone` | Puts the site inside the app in `iphone/`, which opens with `npx expo start` |

Accounts need a Firebase project, which is free. Its configuration goes in the `NUBE` variable; without it everything works the same, only without the account option. The steps are in [`cloud/README.md`](cloud/README.md).

You don’t need to program to change or add lessons: they are text files inside [`content/`](content), and [`content/README.md`](content/README.md) explains the format.

| Folder | What it has |
|---|---|
| `src/core` | The rules of the game, without anything of the browser |
| `src/i18n` | The texts of the interface in each language |
| `src/views`, `src/components` | The screens and their parts |
| `src/platform` | What changes between the web, Android, iPhone and a learning platform |
| `src/cloud`, `cloud` | The account and the syncing, and the rules of the database |
| `content` | The course: lessons, exercises, glossary, sources and diagrams |

Every change in `main` goes through all the tests on GitHub. If anything fails, it isn’t published.

### Names in Spanish that remain

EduLoop was in Spanish until version 2.1. The names of the data it saves are still in Spanish (`puntos` is points, `vidas` is lives), because they are already in people’s browsers, files and accounts. Only [`src/core/saved.ts`](src/core/saved.ts) knows them; the rest of the code uses English names. Old links, like `#/leer/proceso-b`, still work.

## Origin

EduLoop started as a team project at Universidad de los Llanos, in Colombia. This version was rebuilt from scratch.

Code and content under the [MIT](LICENSE) license. The Archivo and OpenDyslexic fonts are under the SIL OFL license.
