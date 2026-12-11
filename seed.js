// CareTrail demo seed — all data is fictional.
const DEMO_TODAY = '2026-12-11';

const SEED = {
  parent: {
    fullName: 'Margaret Thompson', age: 72, dob: '1954-04-18', city: 'Plano, TX', bloodGroup: 'B+',
    conditions: ['Type 2 diabetes', 'Hypertension', 'Knee osteoarthritis'],
    allergies: ['Penicillin'],
    emergencyContact: { name: 'David Thompson', phone: '(312) 555-0148', relation: 'Son' },
    primaryDoctor: 'Dr. Sarah Mitchell, Texas Health Presbyterian Hospital Plano',
    coverage: 'Medicare + supplemental'
  },

  // Margaret owns her record and decides who has access (role = access level).
  members: [
    { id: 'u0', name: 'Margaret Thompson', relation: 'Herself (the patient)', city: 'Plano, TX', role: 'Owner', joined: '2026-09-01' },
    { id: 'u1', name: 'David Thompson', relation: 'Son', city: 'Chicago, IL', role: 'Full access', joined: '2026-09-01', grantedBy: 'u0' },
    { id: 'u2', name: 'Sarah Thompson', relation: 'Daughter', city: 'Austin, TX', role: 'Can add', joined: '2026-09-01', grantedBy: 'u0' },
    { id: 'u3', name: 'Mark Reyes', relation: 'Son-in-law', city: 'Austin, TX', role: 'View only', joined: '2026-09-15', grantedBy: 'u1' },
    { id: 'u4', name: 'Dr. Sarah Mitchell', relation: 'Primary care doctor', city: 'Plano, TX', role: 'View only', joined: '2026-12-01', grantedBy: 'u1', expires: '2027-01-10' },
    { id: 'u5', name: 'Emma Thompson', relation: 'Granddaughter', city: 'Dallas, TX', role: 'View only', joined: '2026-12-10', grantedBy: 'u1', invited: true, contact: 'emma.t@example.com' }
  ],
  currentUser: 'u1',

  visits: [
    {
      id: 'v1', date: '2026-09-12', doctorName: 'Dr. Sarah Mitchell', specialty: 'Primary Care',
      clinic: 'Texas Health Presbyterian Hospital Plano', purpose: 'Annual wellness review',
      questions: ['Is her blood pressure under control?', 'Does the stomach discomfort need treatment?', 'Any vaccines due?'],
      status: 'Completed',
      doctorComments: 'BP 148/90 in clinic — above target. Mild stomach irritation, likely from daily ibuprofen for the knee; stop ibuprofen, start pantoprazole for 8 weeks. Refer to cardiology. Flu shot given.',
      outcome: 'BP above target; referred to cardiology. Pantoprazole started for 8 weeks.',
      nextSteps: 'Book Dr. James Chen (cardiology) within 3 weeks. Keep a home BP log twice daily.',
      followUpDate: '2026-10-30', createdBy: 'u2', createdAt: '2026-09-12T11:40'
    },
    {
      id: 'v2', date: '2026-09-28', doctorName: 'Dr. James Chen', specialty: 'Cardiology',
      clinic: 'Texas Health Presbyterian Hospital Plano', purpose: 'Cardiology referral — high blood pressure',
      questions: ['Is the heart OK?', 'Should the amlodipine dose change?'],
      status: 'Completed',
      doctorComments: 'Home BP log averages 152/94. ECG: normal sinus rhythm, no acute changes. Increase amlodipine 5mg → 10mg daily. Bloods drawn today (HbA1c 7.1%).',
      outcome: 'Amlodipine increased to 10mg. ECG normal.',
      nextSteps: 'Continue home BP log. Return in ~10 weeks with the log.',
      followUpDate: '2026-12-08', createdBy: 'u2', createdAt: '2026-09-28T15:05'
    },
    {
      id: 'v3', date: '2026-10-15', doctorName: 'Quest Diagnostics', specialty: 'Lab draw',
      clinic: 'Quest Diagnostics, W Park Blvd, Plano', purpose: 'Fasting labs — HbA1c and lipid panel (ordered by Dr. Mitchell)',
      questions: [], status: 'Completed',
      doctorComments: 'Lab-only visit. Results posted to portal Oct 17: HbA1c 7.4% (up from 7.1%), potassium 3.3 (low).',
      outcome: 'HbA1c 7.4% and potassium 3.3 flagged for review at Oct 30 visit.',
      nextSteps: 'Discuss results with Dr. Mitchell on Oct 30.',
      followUpDate: '', createdBy: 'u1', createdAt: '2026-10-17T20:10'
    },
    {
      id: 'v4', date: '2026-10-30', doctorName: 'Dr. Sarah Mitchell', specialty: 'Primary Care',
      clinic: 'Texas Health Presbyterian Hospital Plano', purpose: 'Follow-up — lab results and BP',
      questions: ['Why is potassium low?', 'Is the HbA1c rise a concern?', 'When can she stop pantoprazole?'],
      status: 'Completed',
      doctorComments: 'Potassium 3.3 — mildly low; add potassium-rich foods, recheck in 2 weeks. HbA1c up to 7.4%: diet + 20-minute daily walk, recheck in 3 months; consider adding medication if above 7.5%. Finish pantoprazole on Nov 2 and stop.',
      outcome: 'Potassium recheck ordered. Pantoprazole to stop Nov 2. HbA1c recheck in January.',
      nextSteps: 'Potassium recheck at Quest by Nov 13. HbA1c recheck mid-January.',
      followUpDate: '', createdBy: 'u2', createdAt: '2026-10-30T12:20'
    },
    {
      id: 'v5', date: '2026-11-20', doctorName: 'Dr. Robert Hayes', specialty: 'Orthopedics',
      clinic: 'Texas Health Presbyterian Hospital Plano', purpose: 'Right knee pain on stairs',
      questions: ['Does she need surgery?', 'What can she take for pain now that ibuprofen is stopped?'],
      status: 'Completed',
      doctorComments: 'X-ray: moderate medial joint-space narrowing, right knee, consistent with osteoarthritis. No surgery indicated now. Physical therapy 2x/week for 6 weeks. Acetaminophen 500mg as needed, max 3 a day. Avoid NSAIDs given BP and stomach history.',
      outcome: 'Osteoarthritis confirmed. Physical therapy advised. Acetaminophen as needed.',
      nextSteps: 'Start PT within 1 week. Review in 3 months if no improvement.',
      followUpDate: '2027-02-20', createdBy: 'u2', createdAt: '2026-11-20T17:45'
    },
    {
      id: 'v6', date: '2026-12-08', doctorName: 'Dr. James Chen', specialty: 'Cardiology',
      clinic: 'Texas Health Presbyterian Hospital Plano', purpose: 'Cardiology follow-up — BP on amlodipine 10mg',
      questions: ['Is 10mg working?', 'The ankles are a bit swollen — is that the medicine?'],
      status: 'Completed',
      doctorComments: 'Home BP now averages 134/82 — good response. Mild ankle swelling, a known amlodipine side effect; elevate legs, call if it worsens. Continue amlodipine 10mg and atorvastatin 20mg. Refill sent to CVS.',
      outcome: 'BP improved to 134/82. No medication changes. Follow-up Jan 20, 2027.',
      nextSteps: 'Pick up amlodipine refill at CVS. Book follow-up for Jan 20, 2027.',
      followUpDate: '2027-01-20', createdBy: 'u2', createdAt: '2026-12-08T16:30'
    }
  ],

  voiceNotes: [
    {
      id: 'n1', source: 'office', visitId: 'v1', title: 'Dr. Mitchell — Sep 12, 2026', audioUrl: 'audio/n1.m4a', voice: 'female',
      recordedBy: 'u2', recordedAt: '2026-09-12T11:20',
      transcript: "Margaret, thank you for coming in. Your blood pressure today was one forty-eight over ninety. That's higher than I'd like, and it was high last time too. I'm going to send you to Dr. James Chen in cardiology. Please try to see him in the next three weeks. In the meantime, I'd like you to check your blood pressure at home twice a day and write it down. Bring that log to Dr. Chen. Now, about the stomach discomfort. I think the daily ibuprofen for your knee is irritating your stomach. Please stop the ibuprofen. I'm starting pantoprazole, forty milligrams, once a day before breakfast, for eight weeks. Keep taking your metformin as usual. We gave you your flu shot today. If you notice black stools, chest pain, or your blood pressure goes above one sixty over one hundred, call the office right away. I'll see you again at the end of October.",
      takeaways: {
        changed: 'New: pantoprazole 40mg daily for 8 weeks. Stop ibuprofen. BP 148/90 — above target. Flu shot given.',
        next: 'Book cardiology (Dr. James Chen) within 3 weeks. Home BP log twice daily. Return visit end of October.',
        watch: 'Black stools, chest pain, or BP above 160/100 — call the office right away.'
      }
    },
    {
      id: 'n2', source: 'office', visitId: 'v4', title: 'Dr. Mitchell — Oct 30, 2026', audioUrl: 'audio/n2.m4a', voice: 'female',
      recordedBy: 'u2', recordedAt: '2026-10-30T11:55',
      transcript: "Okay, let's go through the labs from Quest. Your potassium came back at three point three. That's a little low. It's not dangerous, but I want it back in range. Eat potassium-rich foods: a banana a day, potatoes, spinach, beans. And I'd like a recheck at Quest in two weeks, so by November thirteenth. Your A1c went from seven point one to seven point four. That's moving the wrong way. Let's work on diet and a twenty-minute walk every day, and we'll recheck in about three months, in January. If it's above seven and a half then, we'll talk about adding a medication. You can finish the pantoprazole on November second and then stop it. Your stomach sounds much better. Watch for muscle cramps or weakness. That can happen with low potassium. If you get those, call us before the recheck.",
      takeaways: {
        changed: 'Potassium 3.3 (low). HbA1c up from 7.1% to 7.4%. Pantoprazole to stop on Nov 2.',
        next: 'Potassium recheck at Quest by Nov 13. HbA1c recheck mid-January. 20-minute walk daily; potassium-rich foods.',
        watch: 'Muscle cramps or weakness (low potassium) — call before the recheck. HbA1c above 7.5% may mean a new medicine.'
      }
    },
    {
      id: 'n3', source: 'office', visitId: 'v6', title: 'Dr. Chen — Dec 8, 2026', audioUrl: 'audio/n3.m4a', voice: 'male',
      recordedBy: 'u2', recordedAt: '2026-12-08T16:05',
      transcript: "Good news, Margaret. Your home readings are averaging one thirty-four over eighty-two. That's a real improvement since we went up to ten milligrams of amlodipine in September. So we're keeping amlodipine at ten milligrams once a day, and atorvastatin at twenty. The ankle swelling you mentioned is a known side effect of amlodipine. It's mild. Put your legs up in the evening. If the swelling gets worse, or you get short of breath, call my office. Don't wait for the next appointment. I've sent your amlodipine refill to the CVS on Preston Road. Please pick it up this week. You should be almost out. Let's see you again on January twentieth. My front desk will book that. Keep doing the home blood pressure log and bring it with you.",
      takeaways: {
        changed: 'No dose changes. BP improved to 134/82 on amlodipine 10mg. Mild ankle swelling noted (known side effect).',
        next: 'Pick up amlodipine refill at CVS Preston Rd this week. Book follow-up for Jan 20, 2027. Keep the BP log.',
        watch: 'Ankle swelling getting worse or shortness of breath — call Dr. Chen\'s office immediately.'
      }
    }
  ],

  documents: [
    {
      id: 'd1', visitId: 'v2', type: 'Lab report', title: 'Basic metabolic panel + HbA1c', date: '2026-09-28',
      source: 'Texas Health Plano Laboratory', uploadedBy: 'u2', uploadedAt: '2026-09-30T09:10',
      results: [
        { test: 'HbA1c', value: '7.1 %', range: '4.0–5.6', flag: 'H' },
        { test: 'Glucose, fasting', value: '138 mg/dL', range: '70–99', flag: 'H' },
        { test: 'Potassium', value: '4.3 mmol/L', range: '3.5–5.1', flag: '' },
        { test: 'Sodium', value: '139 mmol/L', range: '136–145', flag: '' },
        { test: 'Creatinine', value: '0.9 mg/dL', range: '0.6–1.1', flag: '' },
        { test: 'LDL cholesterol', value: '104 mg/dL', range: '<100', flag: 'H' }
      ]
    },
    {
      id: 'd2', visitId: 'v2', type: 'Imaging', title: 'ECG — 12-lead', date: '2026-09-28',
      source: 'Texas Health Plano Cardiology', uploadedBy: 'u2', uploadedAt: '2026-09-28T15:10',
      findings: 'Normal sinus rhythm, rate 72 bpm. Normal axis. No acute ST-T changes. Impression: normal ECG.'
    },
    {
      id: 'd3', visitId: 'v2', type: 'Prescription', title: 'Amlodipine 10mg', date: '2026-09-28',
      source: 'Dr. James Chen', uploadedBy: 'u2', uploadedAt: '2026-09-28T15:12',
      items: ['Amlodipine 10mg tablet — 1 tablet by mouth once daily — #30, 2 refills']
    },
    {
      id: 'd4', visitId: 'v3', type: 'Lab report', title: 'HbA1c + lipid panel', date: '2026-10-15',
      source: 'Quest Diagnostics', uploadedBy: 'u1', uploadedAt: '2026-10-17T20:05',
      results: [
        { test: 'HbA1c', value: '7.4 %', range: '4.0–5.6', flag: 'H' },
        { test: 'Potassium', value: '3.3 mmol/L', range: '3.5–5.1', flag: 'L' },
        { test: 'Total cholesterol', value: '172 mg/dL', range: '<200', flag: '' },
        { test: 'LDL cholesterol', value: '96 mg/dL', range: '<100', flag: '' },
        { test: 'HDL cholesterol', value: '52 mg/dL', range: '>45', flag: '' },
        { test: 'Triglycerides', value: '121 mg/dL', range: '<150', flag: '' }
      ]
    },
    {
      id: 'd5', visitId: 'v4', type: 'Prescription', title: 'Metformin 500mg — 90-day refill', date: '2026-10-30',
      source: 'Dr. Sarah Mitchell', uploadedBy: 'u2', uploadedAt: '2026-10-30T12:25',
      items: ['Metformin 500mg tablet — 1 tablet by mouth twice daily with meals — #180, 1 refill']
    },
    {
      id: 'd6', visitId: 'v5', type: 'Imaging', title: 'X-ray — right knee, 3 views', date: '2026-11-20',
      source: 'Texas Health Plano Radiology', uploadedBy: 'u2', uploadedAt: '2026-11-20T17:50',
      findings: 'Moderate medial compartment joint-space narrowing with small osteophytes. No fracture or effusion. Impression: moderate osteoarthritis, right knee.'
    },
    {
      id: 'd7', visitId: 'v6', type: 'Prescription', title: 'CVS refill — amlodipine + atorvastatin', date: '2026-12-08',
      source: 'Dr. James Chen → CVS Pharmacy, Preston Rd, Plano', uploadedBy: 'u2', uploadedAt: '2026-12-08T16:35',
      items: ['Amlodipine 10mg tablet — 1 daily — #90', 'Atorvastatin 20mg tablet — 1 nightly — #90']
    }
  ],

  medications: [
    { id: 'm1', name: 'Metformin', dose: '500mg', frequency: 'Twice daily with meals', perDay: 2, purpose: 'Type 2 diabetes', status: 'Active', startDate: '2019-03-01', prescribedBy: 'Dr. Sarah Mitchell', visitId: 'v4', tabletsRemaining: 118 },
    { id: 'm2', name: 'Amlodipine', dose: '10mg', frequency: 'Once daily', perDay: 1, purpose: 'Blood pressure', status: 'Changed', startDate: '2024-06-10', prescribedBy: 'Dr. James Chen', visitId: 'v2', tabletsRemaining: 5 },
    { id: 'm3', name: 'Atorvastatin', dose: '20mg', frequency: 'Once nightly', perDay: 1, purpose: 'Cholesterol', status: 'Active', startDate: '2022-01-15', prescribedBy: 'Dr. Sarah Mitchell', visitId: null, tabletsRemaining: 64 },
    { id: 'm4', name: 'Pantoprazole', dose: '40mg', frequency: 'Once daily before breakfast', perDay: 1, purpose: 'Stomach irritation', status: 'Stopped', startDate: '2026-09-12', stopDate: '2026-11-02', stopReason: '8-week course completed; symptoms resolved (decided Oct 30 visit).', prescribedBy: 'Dr. Sarah Mitchell', visitId: 'v1', tabletsRemaining: 0 },
    { id: 'm5', name: 'Calcium + Vitamin D3', dose: '600mg / 400 IU', frequency: 'Once daily', perDay: 1, purpose: 'Bone health', status: 'Active', startDate: '2023-05-02', prescribedBy: 'Dr. Sarah Mitchell', visitId: null, tabletsRemaining: 41 },
    { id: 'm6', name: 'Acetaminophen (Tylenol)', dose: '500mg', frequency: 'As needed, max 3 a day', perDay: 0, purpose: 'Knee pain', status: 'Active', startDate: '2026-11-20', prescribedBy: 'Dr. Robert Hayes', visitId: 'v5', tabletsRemaining: 60 }
  ],

  medChanges: [
    { id: 'c1', medicationId: 'm4', visitId: 'v1', kind: 'Started', oldDose: '', newDose: '40mg daily', date: '2026-09-12', reason: 'Stomach irritation from daily ibuprofen.' },
    { id: 'c2', medicationId: 'm2', visitId: 'v2', kind: 'Dose changed', oldDose: '5mg daily', newDose: '10mg daily', date: '2026-09-28', reason: 'Home BP averaging 152/94 on 5mg.' },
    { id: 'c3', medicationId: 'm4', visitId: 'v4', kind: 'Stopped', oldDose: '40mg daily', newDose: 'Stopped Nov 2', date: '2026-11-02', reason: '8-week course complete; symptoms resolved.' },
    { id: 'c4', medicationId: 'm6', visitId: 'v5', kind: 'Started', oldDose: '', newDose: '500mg as needed', date: '2026-11-20', reason: 'Knee pain; NSAIDs avoided due to BP and stomach history.' }
  ],

  notes: [
    { id: 't1', kind: 'Test result', date: '2026-11-13', text: 'Potassium recheck at Quest this morning: 4.1, back in normal range. Dr. Mitchell\'s nurse called to confirm. Mom is having a banana every day.', createdBy: 'u2' },
    { id: 't2', kind: 'Appointment or call', date: '2026-11-24', text: 'Physical therapy started at Plano Physical Therapy, Tue/Thu 10:00 AM, 6 weeks. I drive her on Tuesdays; Mark covers Thursdays.', createdBy: 'u2' },
    { id: 't4', kind: 'Symptom', date: '2026-12-05', text: 'Ankles more swollen in the evenings this week, especially the left. No shortness of breath. Will mention it to Dr. Chen on the 8th.', createdBy: 'u2' },
    { id: 't3', kind: 'Appointment or call', date: '2026-12-09', text: 'Called Dr. Chen\'s office about the Jan 20 follow-up. They open January bookings on Dec 15. I\'ll call again then.', createdBy: 'u1' }
  ],

  // Flag resolutions (computed flags are hidden when resolved/snoozed). One historic resolved flag.
  flagStatus: {
    'trend-Potassium-hist': { status: 'Done', title: 'Potassium low (3.3) — recheck needed', severity: 'Medium', note: 'Recheck Nov 13: 4.1 (normal).', by: 'u2', at: '2026-11-13' }
  },

  packets: [],
  activity: [
    { at: '2026-12-10T18:30', by: 'u1', text: 'invited Emma Thompson (granddaughter) — view only' },
    { at: '2026-12-09T19:12', by: 'u1', text: 'added a note about booking the Jan 20 follow-up' },
    { at: '2026-12-08T16:35', by: 'u2', text: 'uploaded CVS refill prescription to Dr. Chen visit' },
    { at: '2026-12-08T16:30', by: 'u2', text: 'recorded Dr. Chen visit with a voice note' },
    { at: '2026-11-24T18:02', by: 'u2', text: 'added a note: physical therapy started' },
    { at: '2026-11-20T17:50', by: 'u2', text: 'uploaded knee X-ray to Dr. Hayes visit' },
    { at: '2026-11-20T17:45', by: 'u2', text: 'recorded Dr. Hayes (Orthopedics) visit' },
    { at: '2026-11-13T10:20', by: 'u2', text: 'resolved flag: potassium recheck done' },
    { at: '2026-10-30T12:20', by: 'u2', text: 'recorded Dr. Mitchell follow-up with a voice note' },
    { at: '2026-10-17T20:10', by: 'u1', text: 'uploaded Quest lab report (HbA1c + lipids)' },
    { at: '2026-09-28T15:05', by: 'u2', text: 'recorded Dr. Chen (Cardiology) visit' },
    { at: '2026-09-01T10:00', by: 'u0', text: 'shared her timeline with David (full access) and Sarah (can add)' }
  ]
};
