// Invented sample data, shaped like activity synced from a team's tools. No real person, customer, company or account is described here.
export const org = 'Vantage Contact Centre';
export const people = [
  { id: 'priya', name: 'Priya Nair', title: 'Senior agent' },
  { id: 'daniel', name: 'Daniel Osei', title: 'Agent' },
  { id: 'maya', name: 'Maya Torres', title: 'Agent, joined May 2026' },
  { id: 'liam', name: 'Liam Walsh', title: 'Agent' },
  { id: 'hana', name: 'Hana Sato', title: 'Billing specialist' },
  { id: 'omar', name: 'Omar Haddad', title: 'Agent' },
];
export const tools = [
  { id: 'hubspot', name: 'HubSpot', owner: 'manager', saves: 'Calls, call notes and call backs' },
  { id: 'gmail', name: 'Gmail', owner: 'reps', saves: 'Summaries of customer and team emails', people: ['priya', 'daniel', 'maya', 'liam', 'hana'] },
  { id: 'calendar', name: 'Google Calendar', owner: 'reps', saves: 'Team meetings and their notes', people: ['priya', 'daniel', 'maya', 'liam', 'hana', 'omar'] },
];

// HubSpot figures for each week, by its Friday: [calls handled, calls closed, call backs due, call backs made].
export const weeks = ['2026-06-05', '2026-06-12', '2026-06-19', '2026-06-26', '2026-07-03', '2026-07-10'];
export const figures = {
  priya: [[96, 88, 14, 14], [97, 90, 12, 12], [84, 71, 23, 23], [98, 91, 13, 13], [99, 93, 11, 11], [98, 92, 12, 12]],
  daniel: [[94, 79, 12, 11], [93, 74, 12, 9], [85, 58, 13, 6], [88, 55, 12, 5], [87, 52, 12, 5], [90, 54, 11, 6]],
  maya: [[70, 38, 9, 5], [74, 45, 8, 6], [68, 41, 6, 6], [80, 56, 8, 8], [84, 63, 9, 9], [87, 69, 10, 10]],
  liam: [[95, 73, 9, 7], [95, 74, 9, 7], [84, 61, 8, 6], [94, 72, 9, 7], [96, 75, 7, 6], [96, 76, 9, 8]],
  hana: [[90, 81, 8, 8], [91, 83, 9, 9], [80, 70, 10, 9], null, [91, 80, 11, 10], [92, 84, 9, 9]],
  omar: [[88, 60, 12, 8], [89, 63, 12, 9], [82, 59, 15, 14], [92, 72, 11, 11], [94, 77, 12, 12], [95, 79, 10, 10]],
};

// [person, date, kind, contact, text]
export const records = [
['priya', '2026-06-02', 'call', 'Greta Lund', 'Third call about the same missing parcel. Rang the courier myself and gave her a delivery time the same afternoon.'],
['priya', '2026-06-04', 'call', 'Tom Birch', 'Wanted to move his delivery date. Booked the new slot while he was still on the line.'],
['priya', '2026-06-09', 'email', 'Team', 'Shared a short checklist for address changes, because the same question kept coming up across the team.'],
['priya', '2026-06-10', 'call', 'Nadia Frost', 'Wanted to cancel her plan after two late parcels. Asked what went wrong first, then moved her to a fixed delivery day. She stayed.'],
['priya', '2026-06-11', 'call', 'Owen Pike', 'Asked to cancel because of price. Moved him to the smaller plan and he kept the account.'],
['priya', '2026-06-17', 'call', 'Rosa Klein', 'Cut off by the phone outage and annoyed. Apologised, gave a clear time for the fix, and she calmed down quickly.'],
['priya', '2026-06-18', 'note', 'Outage list', 'Called back all 23 customers who were cut off by the phone outage. Finished by Thursday noon.'],
['priya', '2026-06-23', 'call', 'Ivan Marsh', 'Expected the old 30 day refund window. Explained the change to 14 days in plain words and offered store credit.'],
['priya', '2026-06-25', 'email', 'Team lead', 'Counted 17 calls about the new refund rule this week. Suggested a one page guide so everyone gives the same answer.'],
['priya', '2026-06-30', 'meeting', 'Maya Torres', 'Shadowing session. Maya listened to two upset callers, then took the third call herself.'],
['priya', '2026-07-02', 'email', 'Team lead', 'Finished the refund guide early. Warned that the courier contract change will affect delivery calls next week.'],
['priya', '2026-07-07', 'call', 'Greta Lund', 'Close to leaving over a late order. Arranged a same day replacement and she sent a thank you note.'],
['priya', '2026-07-09', 'note', 'Refund guide', 'Added four questions that came up after the refund guide went live.'],

['daniel', '2026-06-03', 'call', 'Peter Holm', 'Complained about hold time. Explained why the account check took so long.'],
['daniel', '2026-06-04', 'call', 'Lucy Dean', 'Late fee on her bill. Worked it out alone and removed the fee.'],
['daniel', '2026-06-09', 'call', 'Marc Ruiz', 'Late fee question. Unsure about the rules, so transferred him to billing after he had already explained the problem.'],
['daniel', '2026-06-12', 'note', 'Call back list', 'Three call backs not made today. Moved them to next week.'],
['daniel', '2026-06-16', 'call', 'Ines Weber', 'Transferred twice before she reached me again. Asked for a manager.'],
['daniel', '2026-06-18', 'note', 'Case notes', 'Several cases only say "customer called". Need to go back and fill them in.'],
['daniel', '2026-06-19', 'email', 'Hana Sato', 'Sent 16 billing calls to Hana this week. Asked which ones could have been solved without a transfer.'],
['daniel', '2026-06-24', 'call', 'Carla Voss', 'Promised her the wrong refund period. I said 30 days and it is now 14. Billing corrected it later and she was upset.'],
['daniel', '2026-06-26', 'note', 'Call back list', 'Missed 7 call backs. No good system for tracking them, and they slip when the queue gets busy.'],
['daniel', '2026-07-01', 'call', 'Peter Holm', 'Disputed a charge. Put him on hold three times to look for the answer, then transferred to billing.'],
['daniel', '2026-07-02', 'email', 'Team lead', 'Asked for training on billing disputes. Keeps guessing and transferred 21 billing calls this week.'],
['daniel', '2026-07-07', 'call', 'Sara Lind', 'Asked Hana how to handle a disputed charge and closed the call without a transfer.'],
['daniel', '2026-07-08', 'meeting', 'Team lead', 'One to one. Agreed that call backs need reminders in HubSpot, because the paper list is not working.'],
['daniel', '2026-07-09', 'call', 'Marc Ruiz', 'Frustrated about repeating his story after a transfer. Thanked me for being honest that I had to check.'],

['maya', '2026-06-02', 'call', 'Jonas Beck', 'Order tracking question. Closed it without help.'],
['maya', '2026-06-04', 'meeting', 'Team lead', 'One to one. Maya speaks too fast when she is nervous. Agreed to pause after the customer finishes.'],
['maya', '2026-06-05', 'note', 'Case notes', 'Forgot to write the next step on 9 cases this week.'],
['maya', '2026-06-10', 'call', 'Alice Moor', 'Address change. Used the checklist from Priya and needed no help. She said I was very patient.'],
['maya', '2026-06-17', 'call', 'Victor Lane', 'Shouting about being cut off by the outage. Froze at first, then apologised and booked a call back.'],
['maya', '2026-06-18', 'email', 'Team lead', 'Asked to practise calls with angry customers. Learned the email templates during the outage.'],
['maya', '2026-06-24', 'call', 'Beth Cole', 'Disappointed by the 14 day refund rule. Told her what I could do first, then what has changed.'],
['maya', '2026-07-02', 'call', 'Victor Lane', 'Difficult call about a broken item. Stayed calm and he agreed to a replacement.'],
['maya', '2026-07-08', 'call', 'Dina Shaw', 'Courier delay. Explained the new delivery times without asking for help.'],
['maya', '2026-07-09', 'call', 'Felix Roth', 'Upset about a late order. Handled the whole call alone, from start to finish.'],

['liam', '2026-06-03', 'call', 'Karen Holt', 'Password reset. Closed.'],
['liam', '2026-06-10', 'call', 'Sam Udall', 'General question about opening hours. Closed.'],
['liam', '2026-06-16', 'call', 'Karen Holt', 'Password reset again. Closed.'],
['liam', '2026-06-24', 'call', 'Neil Grant', 'Refund request. Sent the policy link.'],
['liam', '2026-07-01', 'call', 'Karen Holt', 'Locked out of her account for the third time. The reset email goes to an old address, so I updated it.'],
['liam', '2026-07-02', 'email', 'IT support', 'Reported that password reset emails go to old addresses. Four customers were locked out this week.'],
['liam', '2026-07-07', 'call', 'Olga Petrov', 'Complained that the phone menu is confusing. She pressed three wrong options before reaching a person.'],
['liam', '2026-07-09', 'email', 'Team lead', 'Six callers said the phone menu is hard to follow. Suggested moving billing to option one.'],

['hana', '2026-06-02', 'call', 'Ruth Adler', 'Charged twice for one order. Refunded the second payment.'],
['hana', '2026-06-04', 'email', 'Finance', 'Sent a list of 14 double charges with account details, so finance can look for the cause.'],
['hana', '2026-06-10', 'call', 'Paul Easton', 'Charged twice and worried about his rent. Refunded him the same day and called to confirm the money had arrived.'],
['hana', '2026-06-11', 'email', 'Finance', 'Finance found the cause of the double charges. Payments are sent again when the page is refreshed.'],
['hana', '2026-06-18', 'email', 'Finance', 'The double charge bug is fixed. No new cases since Tuesday.'],
['hana', '2026-06-19', 'note', 'Billing transfers', 'Took 16 billing calls transferred by Daniel. Most were late fees that any agent can remove.'],
['hana', '2026-07-01', 'call', 'Carla Voss', 'Refund dispute. She was promised 30 days by another agent. Approved it once as an exception.'],
['hana', '2026-07-03', 'email', 'Team lead', 'Offered to run a short session on billing disputes for the team.'],
['hana', '2026-07-08', 'meeting', 'Daniel Osei', 'Went through two disputed charges together. Daniel closed both calls after it.'],
['hana', '2026-07-10', 'note', 'Double charges', 'Checked again for double charges. None since the fix in June.'],

['omar', '2026-06-04', 'call', 'Gwen Tate', 'Waited nine minutes on hold and was angry before we started.'],
['omar', '2026-06-08', 'meeting', 'Team lead', 'One to one. Omar puts callers on hold to search for answers. Agreed to keep the top ten answers open on screen.'],
['omar', '2026-06-17', 'call', 'Henry Wolfe', 'Phone outage. Kept him informed by text and gave him a time for the call back.'],
['omar', '2026-06-25', 'call', 'Gwen Tate', 'Refund question. Had the answer on screen and closed it in four minutes.'],
['omar', '2026-07-01', 'note', 'Hold time', 'Average hold time is down to 95 seconds, my best so far. Keeping prepared answers open made the difference.'],
['omar', '2026-07-08', 'call', 'Leo Brandt', 'Late delivery after the courier change. Gave the new date and a discount code.'],
['omar', '2026-07-09', 'meeting', 'New starter', 'Showed a new colleague how to use the prepared answers.'],
];
