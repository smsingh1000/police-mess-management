# पुलिस मेस मैनेजमेंट पोर्टल (Police Mess Management Portal)

A full-featured, multi-station **Police Mess Management Web Application** built with React, Tailwind CSS, Express, and Firebase.

## Live App
- **Cloud Run URL:** https://police-mess-app-711758690086.asia-southeast1.run.app

## Features
- **Multi-Station Workspaces:** Create a Mess with a unique Station Code (`stationCode`) and share invite links (`/?code=STATION-CODE`) with personnel.
- **Online Self-Attendance:** Morning, Evening, and Extra Diet (`+1`, `+2`, ...) attendance for today and upcoming days, with configurable cutoff times and past-date lock.
- **Attendance Management Studio:** Mess Manager can mark, bulk-update, edit, or delete attendance for any date and export to Excel / A4 PDF.
- **Ration & Expense Tracking:** Log item name, quantity (`kg`, `liter`, `pcs`, `packet`, `cylinder`), amount (`₹`), and filter by any date range (10 days, 1 month, 2 months, custom).
- **Shopping List & Stock Inventory:** Track items to buy, convert purchased items to expenses, manage available stock, and generate A4 Handover Certificates when changing Mess Managers.
- **Auto Per-Diet Billing, Dynamic UPI QR & WhatsApp:** Automatically computes `Total Expense / Total Diets = Per-Diet Rate`, tracks previous arrears (`Carry Forward`), generates dynamic `upi://pay` QR codes, and sends itemized bills via WhatsApp.
- **Member Directory & Excel Import/Export:** Bulk import members from `.xlsx`/`.csv` and export all reports to Excel and printable A4 PDF.

## Local Development
```bash
npm install
npm run build
npm start
```
