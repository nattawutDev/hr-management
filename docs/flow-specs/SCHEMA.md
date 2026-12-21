# Spec of one module, written as JSON to <out file>

{
  "module": "การลา",                       // the feature's name as the SA's feature map writes it
  "map_key": "LEAVE",                       // key from the map: ORG WORK EMP MGT REC TRANSFER CAREER HIPP EXIT TIME LEAVE EVAL TRAIN QUAL ORDER PAY OT DECOR DISC GRIEVE APPEAL SERVICE TASK
  "group": "HR OPERATION",                  // CORE HR DATA · PERSONNEL ENTRY & MOVEMENT · HR OPERATION · HR ADMINISTRATION · SUPPORTING SERVICES
  "flows": [{
    "id": "M4.1A",                           // the SA's own code for the flow (from file name or title)
    "title": "…",                            // VERBATIM from the source
    "version": "1.2.0",
    "source": "02 ทะเบียนประวัติ/การลา/Flow/MOF-HR-BPF-M4.1A_V1.2.0.svg",   // path under SA/Flow-SA
    "made_by": "SA | SANHA | unknown",       // SANHA when the file says SANHA
    "summary": "…",                          // 1–2 plain Thai sentences, ours: what this flow does, start → end
    "lanes": ["…"],                          // VERBATIM lane / actor names
    "steps": [ { "id": "A01", "text": "…", "lane": "…", "kind": "start|task|decision|system|outside|end", "next": "…" } ],
        // id, text, lane and the decision labels inside next: VERBATIM, copied by code from the file, never retyped or reworded.
        // kind "system" = done by this system automatically; "outside" = done in another system or on paper outside ours.
    "screens": [ {
      "key": "m41a-request",                 // short, unique across the whole module, [a-z0-9-]
      "title": "…",                          // the screen's headline as a task, in plain Thai (ours), e.g. "ยื่นใบลาป่วย"
      "role": "…",                           // who uses it, VERBATIM lane name
      "type": "list|form|review|detail|dashboard|document|report|settings",
      "steps": ["A02", "A03"],               // the step ids this screen carries out
      "purpose": "…",                        // one plain Thai line
      "fields": ["…"],                       // what the person enters or sees; from the source where it names them (keep its words); mark a field we propose ourselves with a leading "[เสนอ] "
      "columns": ["…"],                      // for a list or table screen
      "actions": ["…"],                      // buttons; a decision's choices VERBATIM from the flow (e.g. "อนุมัติ", "ไม่อนุมัติ")
      "source_screen": "…",                  // when the source itself already names or draws this screen (a screen list, a mockup): its id and name verbatim; else ""
      "ask_sa": "…"                          // one short question for the SA about this screen if something is unclear; else ""
    } ],
    "not_screens": [ { "steps": ["A05"], "why": "…" } ],   // steps with no screen of ours (system / outside system / paper) and why
    "open_issues": ["…"]                     // the source's own open questions / items awaiting confirmation, verbatim or closely quoted, short
  }],
  "notes": ["…"]                            // anything odd: wrong agency name, duplicate files, unreadable text, a flow without step ids
}

Rules for screens
- Every step a person does inside this system belongs to exactly one screen. Steps of one role done in one sitting share a screen.
- Steps done by the system itself, by another system (DPIS, SEIS, กรมบัญชีกลาง …) or on paper outside have no screen; list them in not_screens.
- Add a list screen where a role must find its items (an inbox of requests to approve, a list of rounds), and a module overview only if the source implies one.
- A decision box is the buttons of the screen where that person decides, not a screen of its own.
- If the source already defines screens (a screen list, a mockup HTML, a PDF of screens), follow its screens and names first, then add only what its flow needs and it lacks.
- Usually 3–10 screens per flow. Thai for all titles. No invented facts: what the source does not say goes in ask_sa or is marked [เสนอ].
