# Affect Studio

[Open Affect Studio](https://helloasuka.github.io/affect-studio/)

Affect Studio is a browser-based prototype for researchers designing interfaces for the self-report of emotional experiences. We designed it to help researchers explore how their choices shape what people can report and what gets recorded. The form covers ten design decisions about study setup, participant support and interface design.

Start with a blank study, select **Try an example**, or use **24 cases** to explore tasks described in published studies. The case examples link to their sources. Settings that the original studies did not specify are illustrative.

## Try a music-listening study

1. Download the [listening study](examples/listening-study.json) using GitHub’s download button.
2. Open Affect Studio, select **Study** → **Open study**, and choose the JSON file.
3. Open **Design brief** → **Try the study**. Enter sample ratings for the opening, the ending and the track as a whole.
4. Revise one rating before submitting it. Inspect **Example records** to see how the initial and revised ratings are linked to the part of the track they describe.

The [text brief](examples/listening-brief.txt) describes the configuration. A [photo diary](examples/photo-diary.json) is also available. Both examples work without personal media.

## How to use your exported interface

1. In **Design brief**, try the task. Select **Export code** and then **Download HTML**. You can also use **Study** → **Export code**. Save the editable study JSON separately if you want to make changes later.
2. Open `participant.html` in a browser. It works offline without installing anything. For the [listening example](https://helloasuka.github.io/affect-studio/examples/participant.html), play your own track separately before starting. Try a fictional response for the opening, ending and whole track.
3. Finish the session and choose **Download JSON** for the complete record or **Download CSV** for a spreadsheet. Check the file, then choose **Clear session** before the next person. Closing or reloading the tab loses unsaved responses. Clearing a session leaves downloaded files on the device.

To include the interface in a web page, put both files in the same folder and insert this line in your page.

```html
<iframe src="./participant.html" title="Emotional self-report" width="100%" height="760"></iframe>
```

The frame keeps the manual download buttons. You need no JavaScript for this. To customise the JSON, open the exported HTML in a text editor, find `INTEGRATION POINT` and add a line such as `data.studyCode = "listening-pilot"` below that comment. This changes only the JSON. Automatic collection needs your own submission and storage system. The exported page blocks network requests by default.

The JSON contains `responses` and any retained `history`. Check the task, report, reference and status before analysing ratings. Omitted answers have no ratings. Each CSV row includes the nested record and prior versions in `record_json` and `history_json`. Use the JSON file for exact text, long traces and drawings. Spreadsheet programs can truncate long cells.

The HTML contains your active prompts, instructions, response options, analysis rules and any files you explicitly choose at export. Anyone with the HTML can inspect those materials. Preview answers and private design notes stay out. Plan consent, storage, transfer and deletion procedures separately. Test the file on the target device before use.

The export reproduces the browser controls. Scheduling, specialised devices, calibrated acquisition, playback constraints and planned analyses require separate implementation. Speech uses typed transcripts. Traces record changes up to 20,000 per response. Word-to-class mappings are recorded separately from participants’ own labels.

## How to cite Affect Studio

If you use Affect Studio or its exported code in your research, please cite the software in the paper or dataset documentation. Use **Cite** in the app to copy the reference or download BibTeX.

Nave, C. (2026). Affect Studio (Version 2.1.0) [Computer software]. https://helloasuka.github.io/affect-studio/

Example for a methods section

> We designed the self-report interface using Affect Studio (Nave, 2026).

## Accessibility

Open **Accessibility check** at any of the ten decisions. Each check suggests a question to ask and a way to try the selected design. In **Design brief**, open **Accessibility checks for task 1** to revisit a decision or **Save checks as text**. Linked tasks have their own lists. The checks are planning aids. Test your design with participants using their own devices and assistive technology.

In the listening preview, use Tab to reach each named slider and the arrow keys to change its value. **Not rated** means no rating has been made. Press Enter or Space to select the starting value. **Review answer** shows both ratings. **Revise** returns to the last response control when available. **Confirm** moves to the next part or the example records.

## Saving and privacy

Use **Study** → **Save editable study** to keep a JSON configuration, or **Save text brief** to download a summary. Reloading the page clears the current session. Opening a study replaces the current draft.

The app processes sample responses in the browser. It does not send responses to a server. Saved designs and text briefs exclude sample responses and local media. Use fictional examples when trying the interface.

Affect Studio is a design and rehearsal tool. The example prompts have not been empirically validated.

## Run locally

Download the repository and open `index.html` in a browser. The page includes its styles, scripts and graphics. No build or installation is required.

To run the checks with Node.js from the repository directory, use

```sh
node tests/label-test.cjs
node tests/listen-test.cjs
node tests/accessibility-test.cjs
node tests/export-test.cjs
```

The tests cover suggested labels, study import and export, the standalone interface, revisions, omissions, response files, citation metadata and accessibility checks. They use a simulated document and cannot verify screen reader output. To regenerate the public listening example after changing the interface, run `node tests/export-test.cjs examples/participant.html`.
