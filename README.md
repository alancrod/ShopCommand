# ShopCommand

A central command portal for sign and wrap shops. Everyone in the shop uses it to keep jobs, production, the schedule, money and teamwork in one place. It is made for any sign shop to use, and it is **100% free**: no trial, no credit card, no charge per person.

This is a **clickable prototype**: a single `index.html` with sample jobs, customers and staff. Open the file in a browser to try it, or use the live copy at **https://shop-command.onrender.com**. There's nothing to install or build. It starts on a front page that explains what Shop Command does, with buttons to look around as any person in the sample shop.

![Front page](docs/screenshots/front-page.jpg)

![100% free](docs/screenshots/front-page-free.jpg)

![Home](docs/screenshots/dashboard.jpg)

## Accounts

Pick a sample person on the front page, or use the account picker under your name at the top of the menu (in the top bar on a phone) to switch between the three levels. The menu is split into Shop, Sales and Admin tabs, so it fits on the screen; each person only sees the tabs they can use. "Sign out" at the bottom of the picker goes back to the front page. The levels:

| Level | Sample people | Can see and do |
| --- | --- | --- |
| **Owner** | Charlie D. (shop owner) | Everything: money, team and accounts, settings, commissions, job profit, deleting. The owner also decides what managers and employees can see and do |
| **Manager** | Celina V. (shop manager) | By default, everything the owner can, including prices, except profit, costs, taxes, team, settings and deleting |
| **Employee** | Maya T. (front desk and sales), Sara K. (designer), Jay P. (print and production), Luis M. (install lead), Dre W. (installer) | The schedule, production and their own jobs. Maya also has extra power from the owner to make quotes and see prices |

The sample shop is a complete template: every person has jobs, hours, to-dos and history, so anyone can try the whole system before setting up their own shop.

## Features

**Working together every day**
- Shop today: who is in, who is off, today's installs and due dates, shared to-dos, and the opening and closing checklists
- To-dos anyone can give to a person or to everyone, with a due date and an optional job
- Opening and closing checklists that reset each day and show who checked each step and when (owners and managers can edit the steps)
- Updates bell: to-dos, @mentions, customer proof answers, time-off decisions and shop board posts since you last looked
- Shop board everyone can post to, with "seen by" on each post

**Jobs and production**
- Your shop's name at the top of the menu; the owner clicks the pencil next to it to change it (the same name as in Settings)
- Home: a greeting with today's date, a big time clock card next to it so people can clock in and out as they walk in, four soft colored cards with progress bars (jobs in progress, due in 7 days, installs this week, money owed or your own jobs), today's tasks with round checks to tick them off, things that need a look, and a side panel with your time clock, a month calendar with each day's installs, drop-offs and due dates, and the shop board. Goals, the production pipeline, install bays and latest activity sit below.
- Job board by stage: Intake, Design, Proof out, Approved, In production, Install and Done (drag and drop), with rush, type and crew filters; arrows move it sideways and empty stages fold into narrow strips
- Job panel: a progress bar of the stages with a one-tap "Move to the next step" button, a due-date badge, call, text and email buttons for the customer, due, install, bay and station cards, rush and "On hold" (with the reason), and tabs for the job, chat, files, time and materials, money and history
- My day for each person (your jobs, to-dos, mentions and installs), and a schedule of installs, drop-offs and due dates by week or by month. Drag a job to another day to reschedule it (press and hold on a phone): the crew gets a note, the job history records it, and Undo puts it back. If a customer cancels, drag it to "Waiting for a new date" until they pick one
- Shop floor mode with big buttons for each machine: Done on a printer sends the job on to the laminator or plotter, still In production, and Done there moves it to Install. Plus a printer and cutter status board
- Work orders and duplicate job

**Wraps and installs**
- Price calculator: a tab for each kind of product (vehicle wrap, lettering and decals, banners, signs, window graphics, wall graphics, channel letters, magnets, T-shirts), and "Add a product type" for anything else you sell
- Vehicle wrap pricing: 38 real vehicle models with panel sizes you can change, coverage (full, no roof, 3/4, half, sides and back), the film and rolls needed, then the price with your cost, profit and margin, add-ons, fleet discount, rush and shop hours, checked against your past wraps
- Lettering pricing: each piece of lettering (name, phone, website, DOT numbers, logo and more) with its size, cut or printed, colors and detail, priced with weeding, setup and a minimum charge
- Install app for the crew's phones: stops in order, directions, before and after photos, checklist and customer signature
- Vehicle check-in: damage marked on a drawing of the vehicle, mileage, fuel, keys, photos, signature and a printable sheet
- Wrap care reminders: 2-week checks, 1-year check-ups, warranty endings and re-wrap offers

**Sales and customers**
- Customers, quotes and invoices with line items, payments, and printable copies
- Product prices: set how each product is priced once (by size, each, by length or by letter height), with quantity breaks, options, minimum order, setup fee, your cost and profit, right in its price calculator tab, and use them inside a quote
- Customer page (a private link for each customer): approve proofs and quotes, see invoices and where each job stands, place an order with an estimated price from your product prices, order again from past jobs, see order history, and message the shop
- Email templates: send quotes, invoices, proofs, install reminders and pickup notices from the right template with the customer's details filled in, open it in your email app or copy it, mark the quote or invoice as sent, and keep a record of every email. Edit the wording in Customize, Emails; follow-ups use the same templates.
- Your books are built in: invoices, payments, costs, profit and taxes all live in Shop Command, so you don't need QuickBooks or another bookkeeping app
- Online store: a public page where customers pick products from your product prices, type a size and quantity, see the price, add to a cart and check out with pickup, delivery or install, artwork files and a needed-by date. Nothing is charged online; orders land on Quotes and one click makes the quote and the customer. Choose what is for sale, the wording and the delivery fee on the Online store page.
- Online orders land on the Quotes page, where one click turns an order into a draft quote
- Leads, and a "Get a quote" form for your website
- Follow-ups for quotes, proofs, overdue invoices and new leads, with messages already written

**Works by itself**
- Automations: 14 things Shop Command does on its own, each with an on/off switch and its own timing. It writes quote follow-ups and marks old quotes expired, turns an approved quote into a job with a deposit invoice, writes late-invoice reminders that get firmer, makes the final invoice and a thank-you after an install, moves approved proofs to print, flags stuck jobs, writes pickup notices, quotes online store orders, reminds customers and installers the day before an install, drafts purchase orders for low material, clocks out anyone who forgot, warns the owner when a job goes over budget, tells you when a contractor finishes and adds a to-do to pay them, and sends the owner a Monday summary. Emails it writes wait on Follow-ups for one tap.

**Team and money**
- Time clock: one Clock in and Clock out button for the crew (the owner doesn't clock), timesheets, and time-off requests with approval
- Owners and managers can fix an employee's clock times, with the reason and the old times shown to the employee
- Inventory with low-stock alerts and purchase orders; anyone can mark a material to order and managers see the request
- Finances: sales, money in, costs and profit by month for any year; where the money goes and where it comes from; top customers and best sellers
- Contractors: mark an invoice line or a job cost as done by a contractor, track what each one was paid, see who needs a 1099, and download the year's totals
- Contractor page: a private link for each contractor with their jobs, addresses, dates and pay, where they mark work done with photos
- Expenses and mileage: regular costs that repeat by themselves, one-time costs with receipt photos, and install trips that log their own mileage
- Cash ahead: money coming in and going out week by week for the next 60 days, with a warning before a tight week
- Taxes: sales tax by quarter, income tax to put aside by IRS due date, and a year-end file for your accountant
- Bank: bring in a CSV statement from your bank or card. Lines with the same amount and a close date as a payment or cost already in Shop Command match by themselves; for the rest, pick the invoice a deposit pays or add the cost (the kind is guessed and remembered for that payee). Skip, undo, several accounts, and lines you already have are skipped. Nothing connects to your bank or moves money
- Reports: a Profit and loss (by year, quarter or month, counted when invoiced or when paid, next to last year) and a Balance sheet for any date (bank, money owed to you, stock, vehicles and machines, card, sales tax to pay, unpaid contractors and loans), to print, save as PDF or download
- Materials used on a job come out of inventory and give job profit its real material cost
- Job profit, profit margin by job type, commissions and install bonuses, and monthly goals
- Gallery of finished work for marketing
- Settings, including the shop name (it shows "Your shop name" until you set it)
- Customize: job types, production stages, machines, bays, inventory lists, vehicles, hours, colors, logo and what each account level can do
- Team access: the owner decides what all managers and all employees can see and do, then changes it for one person if needed
- Employee access: owners and managers can give one employee extra power, such as editing inventory or seeing prices
- Owed to you: who owes what, how late, each customer's on-time rate, average days to get paid, and credit limits that warn on a new quote or invoice
- Customers to call back: good customers who haven't ordered in a while, with an automation that writes the check-in email
- Income tax estimate from your real profit, and 1099s you received
- Quote results by job type (how many you win and how fast), and this year against past years
- Read supplier PDF bills into expenses
- Printed invoices and quotes in a clean, universal look with your colors and logo, a PAID stamp, a job site line, your own numbering, and several emails per customer
- Lock the app with a password after a set idle time, and back up or restore all the shop's data to a file

## Prototype limits

- All data, photos and signatures are saved only in the browser where they were entered (`localStorage`). **Reset sample data** in the sidebar starts over.
- Text and email buttons open the phone's own messaging and email apps. Nothing is sent from the portal.
- "Pay online" is a placeholder. There is no payment processing.
- A real version needs a server, a database and real logins, so the whole shop shares the same data. The prototype is hosted on Render as a static site that updates on every push to main; the shared database and logins are still to come.

## Screenshots

![Shop today](docs/screenshots/shop-today.jpg)

| | |
| --- | --- |
| ![My day for a manager](docs/screenshots/my-day-manager.jpg) | ![My day for an employee](docs/screenshots/my-day-employee.jpg) |
| ![Price calculator: vehicle wrap](docs/screenshots/price-calculator.jpg) | ![Price calculator: product tabs](docs/screenshots/price-calculator-products.jpg) |
| ![Schedule by month](docs/screenshots/schedule-month.jpg) | ![Shop floor](docs/screenshots/shop-floor.jpg) |
| ![Customer page: place an order](docs/screenshots/customer-order.jpg) | |
| ![Email a customer](docs/screenshots/email-compose.jpg) | ![Email templates](docs/screenshots/email-templates.jpg) |
| ![Job panel](docs/screenshots/job-panel.jpg) | ![Job on hold](docs/screenshots/job-panel-hold.jpg) |
| ![Online store](docs/screenshots/online-store.jpg) | ![Store orders on Quotes](docs/screenshots/online-store-orders.jpg) |
| ![Vehicle check-in](docs/screenshots/vehicle-check-in.jpg) | ![Follow-ups](docs/screenshots/follow-ups.jpg) |
| ![Leads](docs/screenshots/leads.jpg) | ![Gallery](docs/screenshots/gallery.jpg) |
| ![Time off](docs/screenshots/time-off.jpg) | ![Job profit](docs/screenshots/job-profit.jpg) |
| ![Install app on a phone](docs/screenshots/phone-installs.jpg) | ![Install stop on a phone](docs/screenshots/phone-install-stop.jpg) |
| ![Finances](docs/screenshots/finances.jpg) | ![Top customers and best sellers](docs/screenshots/finances-customers.jpg) |
| ![Contractors](docs/screenshots/finances-contractors.jpg) | ![Contractor page](docs/screenshots/contractor-page.jpg) |
| ![Expenses and mileage](docs/screenshots/finances-expenses.jpg) | ![Cash ahead](docs/screenshots/finances-cash-ahead.jpg) |
| ![Taxes](docs/screenshots/finances-taxes.jpg) | ![Owed to you](docs/screenshots/finances-owed.jpg) |
| ![Bank](docs/screenshots/finances-bank.jpg) | ![Profit and loss](docs/screenshots/finances-profit-loss.jpg) |
| ![Balance sheet](docs/screenshots/finances-balance-sheet.jpg) | |
| ![Team and accounts](docs/screenshots/team.jpg) | ![Team access](docs/screenshots/team-access.jpg) |
| ![Automations](docs/screenshots/automations.jpg) | ![Home for an installer](docs/screenshots/home-employee.jpg) |
| ![Home on a phone](docs/screenshots/home-phone.jpg) | ![Job board](docs/screenshots/job-board.jpg) |
