# Recording plan

Total time: about 1 minute 30 seconds.

## Before you record

1. Start Docker Desktop.
2. Start with a fresh database. The first command **deletes** projects you added while testing:

   ```bash
   docker compose down -v
   ```

   ```bash
   docker compose up --build -d --wait
   ```

3. Open a terminal with large text, and follow the logs:

   ```bash
   docker compose logs -f app --no-log-prefix
   ```

4. Open http://localhost:4000 in a browser at 1920×1080. Press `F11` for full screen (on a Mac, `Control+Command+F`).
5. Choose light or dark mode. Both are easy to read.
6. Do one full practice run. Then reload the page, so all numbers show "-" again.
7. Close other tabs and turn off notifications.
8. Optional: put the terminal next to the browser for the N+1 part. The 41 `[SQL]` lines look good on video.

## The plan

| Time | Click or show | Line in the speech |
|---|---|---|
| 0:00 - 0:11 | Tab **1. REST vs GraphQL**. Do not click yet. | "Imagine you open a developer's portfolio page..." |
| 0:11 - 0:25 | Stay on tab 1. | "GraphQL has a simple idea for this. Think of a buffet..." |
| 0:25 - 0:32 | Click **Load the card both ways**. | "I built a Developer Portfolio API to test this. Here is the same card..." |
| 0:32 - 0:45 | Point at 5 and 1, then the bytes, then 6 and 6, then the last column. | "REST makes five requests. GraphQL makes one..." |
| 0:45 - 0:50 | Tab **2. N+1 problem**. Click **Run the query**. Show the green **3**. | "Now let me break it. This query needs three SQL queries." |
| 0:50 - 1:02 | Click **DataLoader is ON**, so it says OFF. Click **Run the query**. Show the red **41**. | "I turn off DataLoader... now it's forty-one SQL queries." |
| 1:02 - 1:10 | Tab **3. Abusive query**. Click **Deep abusive query**, then **Send this query**. Show REJECTED and 0. | "Next, I send a very deep query... Zero SQL queries." |
| 1:10 - 1:23 | Show the terminal with the line `[LIMIT] DeepQuery REJECTED`. | "With many users, this matters even more..." |
| 1:23 - 1:30 | Go back to the browser, or show your face. | "What I learned is this..." |

Extra, if you have time: tab **4. Live updates**. Open it in two windows and click **Add project** in one. The project appears in both.

For the 30-second version, use only tabs 1, 2 and 3, one click each.

## Numbers you should see

| Where | Number |
|---|---|
| Tab 1, requests | 5, 1, 1 |
| Tab 1, bytes for Pixel McStack | 1,818, 797, 774 |
| Tab 1, SQL | 6, 6, 6 |
| Tab 2 | 3, then 41 |
| Tab 3, deep query | depth 27, limit 8, status 400, SQL 0 |

If you add projects in tab 4, the bytes in tab 1 can change. The SQL numbers stay the same.

## If something goes wrong

| Problem | What to do |
|---|---|
| The page does not open | Run `docker compose ps`. Both services must say "healthy". |
| "Port is already allocated" | Copy `.env.example` to `.env`, change `APP_PORT` or `DB_PORT`, and start again. |
| Tab 1 shows other bytes | You added projects. Do step 2 again for a fresh database. |
| Password error from the database | You changed `POSTGRES_PASSWORD` after the first start. Run `docker compose down -v` and start again. |
| The page shows an error in red | Look at `docker compose logs app`. |
| The browser fails during the video | Run `docker compose exec app npm run demo`. It shows the same failures in the terminal. |
| You say a line wrong | Stop for two seconds and say the line again. Cut it later. |
