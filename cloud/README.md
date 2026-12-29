# Accounts and syncing

## Turning accounts on

Accounts use a Firebase project on the free plan (Spark), which doesn’t ask for a card.

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com). Google Analytics isn’t needed.
2. Open [Authentication](https://console.firebase.google.com/project/_/authentication/providers), choose the project and turn on **Email/Password**.
3. Open [Firestore](https://console.firebase.google.com/project/_/firestore) and create the database: **Standard** edition, in production mode. In the **Rules** tab, replace everything with the content of [`firestore.rules`](firestore.rules) and publish.
4. Open the [project settings](https://console.firebase.google.com/project/_/settings/general), register a web app (the `</>` button) and copy the `firebaseConfig` block.
5. On GitHub, create the [Actions variable](https://github.com/bahamong/eduloop-app/settings/variables/actions/new) `NUBE` (“cloud” in Spanish) and paste the block. It isn’t a key: it identifies the project and is in plain sight on any page that uses Firebase. What protects the data are the rules of step 3.
6. In the [Actions](https://github.com/bahamong/eduloop-app/actions) tab, open **Test and publish** and then **Android and iPhone apps**, and tap **Run workflow** in each one.

Each publication creates a test account on the site, syncs it between two devices and deletes it. If a step is missing, that check fails.

## Managing Firebase from GitHub (optional)

The [Firebase](https://github.com/bahamong/eduloop-app/actions/workflows/firebase.yml) workflow publishes the rules by itself every time `firestore.rules` changes, and checks that the published ones are the ones in the repository. It needs an administrator key:

1. Open [Service accounts](https://console.firebase.google.com/project/_/settings/serviceaccounts/adminsdk), choose the project and tap **Generate new private key**. A `.json` file is downloaded.
2. Open the file with a text editor, copy everything and save it as an [Actions secret](https://github.com/bahamong/eduloop-app/settings/secrets/actions/new) named `FIREBASE_ADMIN`.
3. Delete the file from your computer.

That key **is secret**: it lets anyone read and change the data of every account. It doesn’t go in the code or in a chat. To revoke it, open [the service accounts in Google Cloud](https://console.cloud.google.com/iam-admin/serviceaccounts), go into `firebase-adminsdk`, **Keys** tab, and delete it. GitHub’s log is public, so the workflow only writes counts.

## How syncing works

The app always saves on the device first; the account is a copy that gets merged. Each device remembers the last progress on which it agreed with the account. When it syncs, it compares three versions (that agreement, what the device has and what the account has) and adds only what is new on each side, so two devices can move forward at the same time.

- First it brings and saves; then it sends. If it is cut halfway, nothing is lost.
- Before sending, it writes down the number of the upload. If the reply never arrives, it finds out later whether the upload got in, and doesn’t add it twice.
- If another device wrote in the meantime, Firebase rejects the upload and the app brings and merges again.
- The language, the theme, the font and any practice left halfway belong to each device and aren’t synced.

The logic is tested with hundreds of random runs of several devices with network cuts, and the whole app against the official Firebase emulator.

**Why Firebase.** It has a free plan without a card and isn’t switched off for lack of use; Supabase pauses free projects after a week without activity. It is used through its web address, without its library, which would weigh more than the whole app.
