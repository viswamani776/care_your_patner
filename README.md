# Care App — Daily Hydration, Meals, Juice & Routine Tracker

Full-stack mobile-first health & hydration tracker built with:
- **Frontend**: React.js + TypeScript + Vite (`frontend/`)
- **Android**: Capacitor + Native Android Kotlin modules (`frontend/android/`)
- **Offline Database**: SQLite via `@capacitor-community/sqlite` (with localStorage fallback in web preview)
- **Backend**: NestJS + TypeORM (`backend/`)
- **Database**: MySQL configured for Hostingial shared hosting (`database/schema.sql`)
- **Authentication**: Self-managed JWT (`accessToken` + `refreshToken`, `bcryptjs` password hashing)

## Native Android Notification Architecture
Located in `frontend/android/app/src/main/java/com/careapp/tracker/notifications/`:
- `CareNotificationsPlugin.kt`: Capacitor bridge exposing channels, permission checks, exact alarm settings, and alarm scheduling.
- `AlarmScheduler.kt`: Uses `AlarmManager` (`setExactAndAllowWhileIdle` with `canScheduleExactAlarms()` check on Android 12+).
- `ReminderAlarmReceiver.kt`: `BroadcastReceiver` triggered by `AlarmManager` to fire notifications.
- `NotificationActionReceiver.kt`: `BroadcastReceiver` handling **Mark Done** and **Snooze 10m** notification actions.
- `NotificationHelper.kt`: Configures `NotificationManager` and `NotificationChannel`s (`care_hydration`, `care_meals`, `care_juice`, `care_activity`).
- `BootReceiver.kt`: `BroadcastReceiver` for `BOOT_COMPLETED`, `QUICKBOOT_POWERON`, and `ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED` to reschedule pending alarms from `AlarmStorage.kt`.

## Running Locally
1. **Frontend (Web Preview)**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
2. **Backend (NestJS + MySQL)**:
   - Import `database/schema.sql` into your Hostingial MySQL database (e.g., via phpMyAdmin).
   - Copy `backend/.env.example` to `backend/.env` and fill in your Hostingial MySQL credentials and JWT secrets.
   ```bash
   cd backend
   npm install
   npm run start:dev
   ```
3. **Android (Capacitor + Kotlin)**:
   ```bash
   cd frontend
   npm run build
   npx cap copy android
   npx cap open android
   ```
   Build and run on an Android device/emulator from Android Studio (requires JDK 17+ and Android SDK).

