# CareTrail — Design v4: sharing + specific updates (Dec 11, 2026)

- **Conceptual model:** "Margaret's record; she chooses who sees it." Shown in the welcome card, the Sharing page header and the footer.
- **Sharing page:** one list of people (patient first), each with an access pill, "Given by … · since …", and an end date if any. Owner / Full access see inline controls: access level dropdown, Remove. Pending invites show "Invited · not joined yet" with Copy link / Cancel.
- **Invite form:** segmented access level with a one-line explanation of each (feedforward), "Access ends" select (Never / 7 / 30 / 90 days). Result: link + Copy, plus toast.
- **Constraints:** people without sharing rights see the list read-only, with a sentence explaining who can change it. The owner row can't be removed.
- **Updates:** segmented "What kind of update?" (Symptom · Appointment or call · Medicine pickup · Test result · Other) above one text box. Kind becomes the entry title (recognition over recall when scanning the timeline).
