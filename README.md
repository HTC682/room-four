# Room Four

When a book club moves, one wrong weekday can cost someone a trip. Room Four helps a library or community organizer review an AI-generated American Sign Language notice **before** anyone relies on it. A fluent ASL reviewer can go straight to a disputed passage. Attendees can receive the organizer's confirmed details in text while the video is on hold.

## Try it in a minute

Download the project ZIP, extract it and open **index.html** in a recent desktop browser with H.264 playback. Keep the four MP4 files beside the HTML. The review page works offline, with no installation, sign-in or API key. Use Tab and Enter or Space to operate the controls.

1. **Book club, Draft 1.** The organizer entered Friday, 6 PM, Library, Room 4. Two real IRIS 5 readbacks both say Monday and omit the room number. Select **Day** to replay the relevant passage. **Room** replays nearby context because there is no detected room number.
2. Switch between **Glance** and **View** and notice the different segment boundaries. Try half speed. **Draft 2** recovers the room number in both readings, but the weekday is still wrong in both. **Draft 3** yields Saturday.
3. Select **View text notice**. The notice retains Friday and Room 4. **Review notes** exports a separate plain-text handoff containing the readings, conflicts, replay times and original script.
4. Choose **Art class** from the event title. Both models agree on four details. Select **Edit details**, change Room 3 to Room 5 and compare again. The existing clip is immediately flagged. The text notice uses the new room. **Reset** restores the original. Edits stay in the tab and disappear on reload.

These are fictional events. A match never approves the video. The review page has no publish button.

## What actually ran

The four clips are unaltered Sign-Speak avatar outputs (`slg.3.md`, `v2-subject-1`). Each was sent separately to `iris.5.glance` and `iris.5.view` for translation from ASL to English. Both readers received just the MP4 and its media type, without the script, venue, expected answer or other hints. [examples.js](examples.js) preserves the inputs, model names, unedited readings, timed segments and SHA-256 checksums. The local page recomputes the comparison on every edit.

The generation and both readings use the same provider. Errors may be correlated. A discrepancy can come from generation, recognition or text parsing. The examples do not establish how often any of these systems is right. No Deaf user study or independent human ASL assessment has been performed.

[Capture code](capture.py) uses the [Sign-Speak REST API](https://docs.sign-speak.com/). It posts one generation, polls for completion, downloads the returned MP4 using a separate connection without the API credential, then submits the bytes for two translations. It saves only the notice, draft, duration and readings with segment times. It does not save the credential, job IDs or signed download URL.

## Optional live capture

This step sends data to Sign-Speak and consumes API credit. Skip it to evaluate the included records for free. Use your own authorized account and only text you have permission to process. Check your plan and available credits first. Do not use personal or sensitive information.

With Python 3.10+ in an isolated environment, copy [example-notice.json](example-notice.json) and edit the event and script. The provided example moves art class to Room 5.

```sh
python -m pip install -r requirements.txt
python capture.py example-notice.json review.json
```

Enter your key at the hidden terminal prompt. Choose **Open record** in the page and select the new JSON. The file contains the full draft and transcripts. Keep it private unless you have permission to share it. A fresh run can produce different results.

## Scope and checks

- [facts.js](facts.js) compares an English weekday, local time, one of eight venue types and a numeric room. A missing, conflicting or ambiguous value in either reading prompts review. Certain negative or alternative phrasings also trigger a hold. The parser can miss ambiguities and does not check event name, calendar date, time zone, fluency or overall meaning.
- A highlighted passage is a timed model segment, sometimes an entire sentence. When a fact is missing, nearby context or the whole clip is offered. An edit tests the existing draft and never regenerates it.
- Run `node --test test-facts.js` with Node.js 20+ to verify all four video checksums and the comparison behavior. With the Python requirement installed, run `python -m unittest -v` to test the capture protocol offline using mock responses.

## Credits and rights

HTC682 built this entry during the IRIS 5 Hackathon with OpenAI Codex assistance for design, programming, testing, API experiments, documentation and demo production. All app code, examples and workflow were created for this entry. Sign-Speak supplied the avatar and recognition services through the standard hackathon credits. The four synthetic clips contain no user recordings.

Original project materials © 2026 HTC682. All rights reserved. Sign-Speak materials and third-party dependencies remain subject to their respective terms.
