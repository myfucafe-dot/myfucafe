# Face attendance kiosk

Owner decisions (2026-12-22): shared kiosk tablet, template + photo saved with each punch, Manager-approved manual punch when the face is not recognised.

## How it works
1. Owner creates a separate Kitchen or Cashier account for the tablet (Staff → Add employee), then Face attendance → "Use as kiosk".
2. A Manager/Admin/Owner enrols each employee (Face attendance → Enroll face). The employee must tick the privacy notice. 3 to 5 samples are captured. Only a 128-number template is saved (no enrolment photo).
3. On the tablet open `/#/kiosk` and sign in with the kiosk account. The camera finds a face, the browser makes a 128-number descriptor, and **the database does the matching** (`kiosk_identify`, `kiosk_punch`). The browser never receives templates.
4. The employee taps Time in / Break out / Break in / Time out. A photo (about 10 KB) is saved with the event. Events stay immutable.
5. Not recognised: "Manual punch request" creates a normal attendance correction with the photo attached. A Manager approves or rejects it in Approvals / Attendance. The kiosk cannot approve anything.

## Safeguards
- Templates, photos and attempts have RLS on and no client grants; only SECURITY DEFINER functions touch them.
- Kiosk functions work only for an account the Owner marked as kiosk. A kiosk account cannot be enrolled.
- Enrolment stops if a new face is too close (< 0.40) to another enrolled employee.
- Match rule: distance <= 0.45 and at least 0.06 better than the second-best employee. Otherwise "not recognised".
- Consent is recorded (who, when, notice version). Removing a face deletes the templates and marks consent withdrawn.
- Photos and attempts are deleted automatically after the retention period (default 60 days, Owner can set 7 to 365). Deletion runs whenever a kiosk punch is saved (no scheduler needed).
- Every enrol, removal, kiosk punch, manual request and setting change is in the audit log.

## Known limits (be honest with staff and the Owner)
- **No liveness check.** A printed photo or a photo on a phone might fool the camera. The saved photo per punch lets a Manager spot this. Treat it as an extra check, not proof.
- The thresholds (0.45 and 0.06) were chosen conservatively but **not calibrated on real MYFU staff**. Test with the real team, tell me about false rejects or false accepts, and the numbers can be tuned.
- Accuracy depends on light, camera quality and angle. Keep the tablet at face height with the light in front of people.
- Test status: database rules were tested with simulated data (all rolled back). The browser engine was tested with one public test photo as a fake camera and a mocked server. It has NOT been tested with the real staff, the real tablet, or the live Supabase.
- The privacy notice text is a draft. It must be reviewed by a lawyer (Data Privacy Act) before real use. Biometric data is sensitive personal information.
- The employee names are listed on the kiosk "manual punch" form.

## Files
Migrations 000013 (tables and functions), 000014 (kiosk off), 000015 (first Time in fix). Self-hosted engine: `apps/site/public/vendor/face-api-1.7.15.js` (MIT, @vladmandic/face-api) and `apps/site/public/models/` (about 7 MB).

## Kiosk screen (Face-ID style, 2026-12-22)
Full-screen live camera with an oval guide. Gold scanning line while it looks, green ring and check when it recognises you, red ring and shake when it does not, with a short sound (and vibration on phones). When only one action is possible (for example Time in, or Break in) it says "Time in will be recorded in 3…" and records by itself unless you tap "Not me". When two actions are possible (Break out or Time out) it shows two big buttons. After recording, the next person is served once the face has left the camera. Full-screen button, and the screen is kept awake while the kiosk is open.
Still not included: a liveness check (blink or head-turn), see Known limits.
