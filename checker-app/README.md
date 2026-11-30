# MugoBus Checker (Android)

A small app for **checkers**. It starts a trip, shares the bus's GPS position **with the screen off**,
and ends the trip. Boarding and QR scanning still happen on the website for now.

It is a separate Expo app (not part of the pnpm workspace, so it never touches the API and website
builds). It calls the same API routes as the website: `POST /auth/login`, `GET /checkin/trips`,
`POST /checkin/trips/:id/start`, `/location` and `/end`. **No server change is needed.**

## How the background sharing works

1. The checker taps **Start trip**. The app first makes sure location is allowed "all the time" and
   GPS is on, so a trip is never started without a way to share it.
2. The app starts a background location task (`src/tracking/task.ts`). Android keeps it alive with a
   notification: "MugoBus is sharing this bus's location".
3. About every 20 seconds the task sends the newest reading to the API. It reads the login and the
   trip from the phone's secure storage, never from the screen.
4. A reading that cannot be sent (no signal) is dropped: the server keeps only the newest position, and
   the next one goes out 20 seconds later.
5. Sharing stops by itself when the trip ended (404/409), the login ended (401), the account may no
   longer do it (403), the person taps **End trip**, logs out, or 24 hours have passed.

The rules for all of this are plain functions in `src/logic/tripTracking.ts`, with tests.

## Run it

```bash
cd checker-app
npm install
cp .env.example .env        # then set EXPO_PUBLIC_API_URL
npm test                    # the rules
npx tsc --noEmit            # types
```

Background location does **not** work in Expo Go on Android. You need an installed build:

```bash
npm install -g eas-cli
eas login
# edit eas.json: set EXPO_PUBLIC_API_URL for the "preview" profile
eas build -p android --profile preview      # makes an .apk you can install directly
```

Download the `.apk`, copy it to the checker's phone, open it and allow "install from unknown
sources" once. There is no Play Store review for an `.apk` that you hand out yourself.

## Before you trust it: test on the real phone

Test on the cheapest phone a checker will really use (Tecno, Infinix, Itel, Samsung A series).
Many Android brands stop background apps to save battery.

1. Log in, finish the phone setup screen, start a trip, **turn the screen off**, and go for a drive.
2. Watch the bus on the passenger tracking page. The position should keep moving.
3. Leave it 30 minutes with the screen off, in a pocket, on a charger and then not on a charger.
4. Walk through a place with no signal, then come back: sharing should resume without opening the app.
5. Open the recent apps list and see what happens. **Do not swipe the app away**: Android may then
   stop it. Say this to every checker.

If the position stops while the screen is off, the cause is almost always the phone's battery setting
(see the setup screen). https://dontkillmyapp.com lists the steps for each brand.

## Not done yet

- The MugoBus icon and splash (the files in `assets/` are Expo's placeholders).
- Boarding list and QR scanning.
- The final design (a prompt for Google Stitch was prepared); the screens are a simple first version.
- Amharic text is a first draft: have a native speaker read it.
- iPhone: not built or tested. Checkers should use a dedicated Android phone.
- "Delay this trip" (a planned feature).

## Privacy

The phone's location is shared only between **Start trip** and **End trip**, and the checker sees a
permanent notification while it is. Tell checkers and operators this before they use it.
The login token is kept in the Android Keystore (expo-secure-store), and Android backup of the app is off.
