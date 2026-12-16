# Learning Hub: database setup (stage 1)

Stage 1 adds the database foundation only. **Nothing changes on the public site yet.**
The Learning Hub keeps working exactly as before until later stages switch it over.

## What stage 1 adds

- A Postgres database (Neon) for courses, pathways and settings. Later stages add enrolments,
  bookings, learner accounts and progress.
- Six pathways and seventeen courses, all created as **drafts with enrolment closed**.
- Editable settings: default course fee, individual-session fee, consultation options
  (30 min / 1 hour), and payment instructions. Initial values: KSh 500 per course,
  KSh 500 per session, KSh 100 for 30 minutes, KSh 150 for 1 hour.

## One-time setup

1. **Create the database.** In Neon, create a project in **Europe (Frankfurt)** with only
   *Postgres database* switched on.
2. **Create the tables.** In the Neon dashboard open **SQL Editor**, paste the contents of
   `db/migrations/001_learning_hub_foundation.sql`, and run it. It is safe to run again.
   (Developers can run `npm run db:migrate` instead.)
3. **Add the connection string to Vercel.** In Vercel open the project, then
   *Settings → Environment Variables*, and add:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon connection string (starts with `postgresql://`) |

   Keep it private. Never commit it or paste it into chat, issues or pull requests.
4. **Put Vercel's functions next to the database.** In Vercel: *Settings → Functions → Function
   Region*, choose **Frankfurt (fra1)**, then redeploy.
5. **Enter the payment number** (stored in the database, not in the repository). Run this once in
   the Neon SQL editor, replacing the number:

   ```sql
   UPDATE lh_settings
   SET value = jsonb_set(value, '{number}', '"07XXXXXXXX"'), updated_at = now()
   WHERE key = 'payment';
   ```

   Stage 2 adds an admin screen for this and for all fees.

## Local development

Create `.env.local` (it is git-ignored) containing `DATABASE_URL=...`, then:

```bash
npm install
npm run db:migrate   # apply the SQL files to the database in DATABASE_URL
npm run test:db      # run the database checks (needs no database or secrets)
```

## Payments

The first version uses **manual verification**. A learner pays to the Pochi la Biashara number
shown on the page and enters the M-Pesa confirmation code. The admin checks it against the
M-Pesa message and marks it as paid. Nothing is described as paid until it has been verified.
Pochi la Biashara has no public API for automatic confirmation, so this is the supported route.

## Managing pathways, courses and fees (admin)

Sign in to the admin portal. The **Learning Hub Studio** tab now starts with *Pathways, Courses & Fees*:

- **Courses** – add, edit, delete, publish/unpublish and reorder pathways and courses. New courses start as drafts; a course must be published before enrolment can open.
- **Fees & payment** – default fees, consultation lengths and fees, and the payment method/number/instructions shown to learners. Enter the Pochi la Biashara number here; it is stored in the database, not in the repository.

All of these actions are admin-only (checked on the server). Run `npm run test:admin` to test the rules.


## Public course pages and waitlist (stage 3)

Stage 3 adds the public side of the courses. Visitors need no account.

- **`/learning-hub/courses`**: the catalogue, headed "Learn data analysis, step by step". It lists only **published** courses in published pathways.
- **`/learning-hub/courses/<course-slug>`**: one course (what you will learn, who it is for, what is needed, the fee). While enrolment is closed it shows a **waitlist form**. When enrolment is open it shows a "Message to enrol" button until online enrolment arrives in a later stage.
- Courses that are **drafts** (or in an unpublished pathway) cannot be seen and show "not found". Nothing appears publicly until you publish a course in the admin.
- The Learning Hub page shows a "View courses" banner only when at least one course is published.

### One-time step after deploying stage 3

Add the waitlist table, the same way as in stage 1: paste the contents of
`db/migrations/002_learning_hub_waitlist.sql` into the Neon **SQL Editor** and run it (or run `npm run db:migrate`).
It is safe to run again. Until this is done the waitlist form will show a friendly error.

### The waitlist

- Stores a name and an email for a course. The email is saved in lower case, so one person cannot join the same course twice.
- Protected by a hidden spam field and a limit of 8 attempts per 10 minutes per visitor.
- The email is used only to tell people when enrolment opens. To read the list, run in the Neon SQL editor:

  ```sql
  SELECT c.title, w.name, w.email, w.created_at
  FROM lh_waitlist w JOIN lh_courses c ON c.id = w.course_id
  ORDER BY c.title, w.created_at;
  ```

  (An admin screen for the waitlist can be added in a later stage.)

### Before you publish the first course

Fill in the course details in the admin (summary, description, what you will learn, duration, format). Empty parts are hidden on the page, so a half-filled course looks thin rather than broken.
