# Founder Command Centre

Open Today and set a goal. People with saved layouts can use **Edit dashboard → Add widget → Focus**. Layouts that already show the list keep its position. The default layout puts Focus beside the list on desktop and above it on phones.

## Plan a workday

- In Clear your head, enter “Patch checkout by Friday 45m high priority for Luup”. If an open project is named Luup, this associates the item with that project. A deadline alone keeps the task in the list. Use “Friday at 10am” to schedule it.
- Use Plan & history to change working hours, edit priority, duration, deadline or project, and inspect recent focus sessions. The initial workday runs from 9 am to 6 pm.
- Pick an existing task in Top 3 or add a priority to create a task. Checking either linked entry updates the other. Use Review unfinished work to bring an individual task forward.
- Press ! beside a list item to flag it as urgent. During focus, choose Keep working or Pause and switch. After finishing the interruption, resume the paused session. Elapsed time excludes pauses.
- On another paired device, wait for sync and select Continue here. A handoff requires a successful revision check. When offline, stay on the current device until it reconnects. Concurrent changes can require review in Me.

## Release checks

Use a test planner and a local Worker. Run npm run build, npm run test:db and the Playwright suite against the production preview with LUP_PRODUCTION=1. The sync scenario can also use a test Windows build with LUUP_NATIVE=1. Verify backups, older clients and a reconnect before public rollout. Install the updated Worker before enabling new clients. Once a planner contains founder data, older clients must update to save to that planner.

### Calendar setup is deferred

The default build leaves provider sign-in and availability requests off. Keep VITE_LUUP_CALENDARS unset until both providers have been tested. Apply worker/schema.sql to the intended D1 database. Register the sync Worker origin followed by /calendar/callback as the exact web redirect for both providers. Configure GOOGLE_ID, GOOGLE_SECRET, OUTLOOK_ID, OUTLOOK_SECRET and CALENDAR_KEY as Worker secrets. CALENDAR_KEY must be 32 random bytes encoded as base64. Keep this key stable. Replacing it requires reconnecting calendars.

The optional integration requests Google calendar.freebusy and Microsoft Calendars.ReadBasic with offline access. Tokens are stored encrypted in D1. Only busy intervals are returned to paired clients. Link from the HTTPS web planner. Verify each provider with a test account, check overlapping commitments, revoke access, disconnect and confirm the schedule fallback. Live sign-in and provider consent have not been verified.

