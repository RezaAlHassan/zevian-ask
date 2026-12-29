// The second invented sample: a small team that makes a plant care app. No real person, user, company or app is described here.
export const org = 'Plant care app';
export const people = [
  { id: 'nora', name: 'Nora Lindqvist', title: 'Product lead' },
  { id: 'elin', name: 'Elin Berg', title: 'Product designer' },
  { id: 'marco', name: 'Marco Silva', title: 'Android developer' },
  { id: 'aisha', name: 'Aisha Rahman', title: 'iOS and web developer' },
  { id: 'theo', name: 'Theo Brandt', title: 'Customer support' },
];
export const tools = [
  { id: 'github', name: 'GitHub', owner: 'manager', saves: 'Releases, work in progress and bugs' },
  { id: 'figma', name: 'Figma', owner: 'manager', saves: 'Designs and their status' },
  { id: 'play', name: 'Google Play', owner: 'manager', saves: 'App reviews' },
  { id: 'gmail', name: 'Gmail', owner: 'reps', saves: 'Summaries of support emails', people: ['theo'] },
  { id: 'calendar', name: 'Google Calendar', owner: 'reps', saves: 'Team meetings and their notes', people: ['nora', 'elin', 'marco', 'aisha', 'theo'] },
];
export const weeks = ['2026-06-05', '2026-06-12', '2026-06-19', '2026-06-26', '2026-07-03', '2026-07-10'];

// What users write about. A topic also links the design or the fix for it.
export const topics = {
  late: { name: 'Late watering reminders', type: 'problem' },
  photo: { name: 'Photo uploads that fail', type: 'problem' },
  signin: { name: 'Sign in emails that never arrive', type: 'problem' },
  cancel: { name: 'Finding how to cancel', type: 'problem' },
  share: { name: 'Sharing plants with family', type: 'request' },
  dark: { name: 'Dark mode', type: 'request' },
  widget: { name: 'A Home Screen widget', type: 'request' },
};

// [person, date, kind, title or user, text, { state, on, topic }]
export const records = [
['marco', '2026-06-04', 'release', 'Plant search', 'Search now finds plants by common name and by Latin name.', { state: 'shipped', on: 'Android' }],
['aisha', '2026-06-11', 'release', 'New sign up page', 'The sign up page asks for an email only. The old page asked for five fields.', { state: 'shipped', on: 'web' }],
['marco', '2026-06-18', 'release', 'Smaller download', 'The app went from 48 to 31 MB after unused plant pictures were removed.', { state: 'shipped', on: 'Android' }],
['aisha', '2026-06-25', 'release', 'Photo timeline', 'Each plant shows its photos in order of date.', { state: 'shipped', on: 'iOS' }],
['marco', '2026-07-01', 'release', 'Dark mode', 'Dark colors follow the phone setting. Users can also turn them on in Settings.', { state: 'shipped', on: 'Android', topic: 'dark' }],
['aisha', '2026-07-02', 'release', 'Dark mode', 'Dark colors follow the iPhone setting.', { state: 'shipped', on: 'iOS', topic: 'dark' }],
['marco', '2026-07-07', 'release', 'Offline watering log', 'Users can mark a plant as watered without a connection. The log syncs later.', { state: 'shipped', on: 'Android' }],
['marco', '2026-07-08', 'release', 'Late reminder fix', 'Battery saving delayed the reminders. They now use exact alarms and arrive on time in all 40 test runs.', { state: 'shipped', on: 'Android', topic: 'late' }],
['marco', '2026-07-09', 'release', 'Larger text', 'Plant cards keep their layout when the phone uses its largest text size.', { state: 'shipped', on: 'Android' }],
['aisha', '2026-07-09', 'release', 'Faster plant page', 'The plant page opens in 1 second. It took 4 seconds before.', { state: 'shipped', on: 'web' }],
['aisha', '2026-07-10', 'release', 'Editable repotting date', 'Users can correct the date a plant was repotted.', { state: 'shipped', on: 'iOS' }],

['aisha', '2026-07-08', 'pull request', 'Photo upload retry', 'Large photos time out on slow connections. The upload will shrink the photo first and try again on its own. Tests are left.', { state: 'building', on: 'web and phones', topic: 'photo' }],
['marco', '2026-07-09', 'pull request', 'Home Screen widget', 'The widget shows the plants to water today. It works on a test phone, and the refresh after midnight is still wrong.', { state: 'building', on: 'Android', topic: 'widget' }],
['aisha', '2026-07-07', 'issue', 'Sign in email delivery', 'Some mail services reject our sign in emails. Waiting for the email provider to approve the new sending address.', { state: 'blocked', on: 'web and phones', topic: 'signin' }],
['marco', '2026-07-06', 'issue', 'Crash on a plant without a name', 'Opening a plant that has no name closes the app. Happened to 12 users.', { state: 'open', on: 'Android' }],
['marco', '2026-07-10', 'issue', 'Reminder time resets after an update', 'Two testers saw their reminder time go back to 9 AM after updating the app.', { state: 'open', on: 'Android' }],

['elin', '2026-06-12', 'design', 'Dark mode colors', 'Checked every screen for contrast and handed the colors to Marco and Aisha.', { state: 'built', topic: 'dark' }],
['elin', '2026-06-24', 'design', 'Photo timeline', 'Tested with four users. All four found an old photo without help.', { state: 'built' }],
['elin', '2026-07-03', 'design', 'Family sharing invite', 'Three screens: invite by link, accept, and choose who waters which plant. Nora approved them.', { state: 'ready', topic: 'share' }],
['elin', '2026-07-08', 'design', 'Simpler settings page', 'Puts the subscription and the cancel button at the top. Texts and states are complete.', { state: 'ready', topic: 'cancel' }],
['elin', '2026-07-09', 'design', 'Empty plant list', 'New users see one clear button to add their first plant. Light and dark versions are done.', { state: 'ready' }],
['elin', '2026-07-07', 'design', 'Plant health check', 'Five questions that suggest why leaves turn yellow. Nora is reading the texts.', { state: 'review' }],
['elin', '2026-07-10', 'design', 'Shorter first use', 'Cuts the first use from seven screens to three. Waiting for comments from Marco and Aisha.', { state: 'review' }],
['elin', '2026-07-06', 'design', 'Repotting guide', 'The layout is done. Waiting for step by step photos from the photographer.', { state: 'blocked' }],

['theo', '2026-06-03', 'review', 'Sofia L.', 'The watering reminder came three hours late and my fern was dry.', { on: 'Android', topic: 'late' }],
['theo', '2026-06-11', 'email', 'Ben Archer', 'Reminders arrive in the evening. He set them for 8 AM.', { on: 'Android', topic: 'late' }],
['theo', '2026-06-18', 'review', 'Mina K.', 'Good app, but the reminders are late on my phone.', { on: 'Android', topic: 'late' }],
['theo', '2026-06-25', 'email', 'Carl Odum', 'Got no reminder for two days, then four at once.', { on: 'Android', topic: 'late' }],
['theo', '2026-07-02', 'review', 'Yara T.', 'Late reminders again. I now use my own alarm.', { on: 'Android', topic: 'late' }],
['theo', '2026-07-07', 'review', 'Pavel R.', 'Watering reminder came at midnight.', { on: 'Android', topic: 'late' }],
['theo', '2026-07-09', 'email', 'Ben Archer', 'Reminders were still late yesterday. He had not installed the new version yet.', { on: 'Android', topic: 'late' }],
['theo', '2026-06-16', 'email', 'Lucia Prado', 'Photo upload stops at 90 percent on her home connection.', { on: 'iOS', topic: 'photo' }],
['theo', '2026-06-30', 'review', 'Jon W.', 'Cannot add a photo of my plant. It keeps failing.', { on: 'Android', topic: 'photo' }],
['theo', '2026-07-06', 'email', 'Greta Holst', 'Three photos failed to upload. Smaller ones worked.', { on: 'iOS', topic: 'photo' }],
['theo', '2026-07-08', 'review', 'Ravi S.', 'Photo upload spins forever on mobile data.', { on: 'Android', topic: 'photo' }],
['theo', '2026-07-10', 'email', 'Olga Finn', 'Lost the photo she took of a new plant because the upload failed.', { on: 'web', topic: 'photo' }],
['theo', '2026-06-04', 'email', 'Hugo Marin', 'Never got the sign in email. Checked the spam folder too.', { on: 'web', topic: 'signin' }],
['theo', '2026-06-23', 'email', 'Dana Wolfe', 'Sign in email did not arrive at her work address.', { on: 'web', topic: 'signin' }],
['theo', '2026-07-07', 'email', 'Kofi Mensah', 'Waited an hour for the sign in email and gave up.', { on: 'iOS', topic: 'signin' }],
['theo', '2026-06-12', 'email', 'Paula Renn', 'Could not find where to cancel her plan. Sent her the steps.', { on: 'iOS', topic: 'cancel' }],
['theo', '2026-07-01', 'review', 'Tom H.', 'The cancel button is hidden deep in the settings.', { on: 'Android', topic: 'cancel' }],
['theo', '2026-06-08', 'email', 'Irene Falk', 'Wants to share her plants with her partner while she travels.', { on: 'iOS', topic: 'share' }],
['theo', '2026-06-17', 'review', 'Dev P.', 'Please let two people use the same plant list.', { on: 'Android', topic: 'share' }],
['theo', '2026-06-29', 'email', 'Marta Oliveira', 'Asked for a family account so her son can water the plants.', { on: 'web', topic: 'share' }],
['theo', '2026-07-09', 'email', 'Sam Keller', 'Asked if a neighbour can see the watering list during a holiday.', { on: 'iOS', topic: 'share' }],
['theo', '2026-06-10', 'review', 'Lena G.', 'Too bright at night. Please add a dark mode.', { on: 'Android', topic: 'dark' }],
['theo', '2026-06-24', 'review', 'Amir J.', 'A dark mode would make this perfect.', { on: 'Android', topic: 'dark' }],
['theo', '2026-06-22', 'review', 'Nils B.', 'I want to see what to water on my Home Screen.', { on: 'Android', topic: 'widget' }],
['theo', '2026-07-03', 'email', 'Chloe Baird', 'Asked for a widget, because she forgets to open the app.', { on: 'Android', topic: 'widget' }],

['nora', '2026-06-15', 'meeting', 'Team', 'Planning. Agreed to finish dark mode before any new feature, because it was half built.'],
['nora', '2026-06-29', 'meeting', 'Team', 'July plan. The order is late reminders, then photo uploads, then family sharing.'],
['nora', '2026-07-06', 'meeting', 'Elin Berg', 'Went through the family sharing screens. Approved them and kept children accounts for later.'],
['nora', '2026-07-10', 'meeting', 'Team', 'Weekly review. Family sharing starts on Monday. The widget waits until sharing is out.'],
];
