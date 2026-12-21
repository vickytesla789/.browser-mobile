# .BROWSER Mobile

**By Zetelium • Author: vicky**

A privacy-first, responsive mobile and tablet browser built with React 19, TypeScript, Vite, and Capacitor Android.

## Key Features
- **Phone & Tablet Adaptive Layouts**: Automatic or manual Phone / Tablet layout modes with a Safari-inspired interface and spring animations.
- **Bottom or Top Search Bar**: Switch bar placement anytime and save it as your default view.
- **Safari-Style Page Menu (`...`)**: Page Zoom (`50%–200%`), multi-select **Hide Distracting Items** (`✓ Done` / `✕ Cancel` + **Show Hidden Items**), Request Desktop Website, Find on Page (Spotlight Search), Bookmarks, Favorites, Reading List, Reduce Privacy Protections, Play All Animations, Hide Toolbar, and per-site Website Settings.
- **Website Settings**: Request Desktop Website, Use Reader Automatically, Open Links in Profile, and on/off Device Access switches (Camera, Microphone, Location, Notifications, Pop-ups).
- **Profiles, Containers & Tab Groups**: Multiple profiles with optional PIN locks, isolated Containers, Tab Actions dropdown, and blocked-websites security.
- **App Security & Biometrics**: Optional Biometrics / PIN lock, automatic privacy blur when minimized for Private & Ghost tabs, auto-exit for Ghost tabs on close, and preserved Private tabs with unlock prompt.
- **Passwords, Autofill, Downloads & Accessibility**: Built-in Password Manager, Autofill, circular Download progress indicator, Background Wallpaper & Glassy Effect controls (blur & opacity), and Accessibility options.
- **Signed Android Release APK**: Automated GitHub Actions build with network CA certificate trust across Android 5.1–14+.

## Build Locally
```bash
npm install
npm run typecheck
npm run android:sync
```

## License
MIT License — Copyright (c) 2026 Zetelium (Author: vicky). See [LICENSE](LICENSE).
