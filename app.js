import { sources } from "./sources.js";

const byId = (id) => document.getElementById(id);
const { roles, papers } = sources;
const evidence = [
  { id: "recovery", title: "Failure recovery in a tabletop assembly task",
    line: "I built a tabletop insertion benchmark and labeled failed attempts by the first lost contact, then compared when two retry policies chose to intervene." },
  { id: "vision", title: "Visual cues for policy adaptation",
    line: "I tested a vision-guided manipulation policy under changes in lighting and object position, and recorded which shifts caused its first incorrect action." },
  { id: "simulation", title: "Checking simulation results on hardware",
    line: "I wrote a replay tool that aligned simulated gripper traces with hardware logs so our student team could locate where a grasp began to drift." }
];
// Paper-specific questions are hypotheses for the fictional applicant to discuss.
const connections = {
  "2612.14378": "Could a library of short contact motions provide a useful recovery action when a grasp slips?",
  "2612.13848": "Could the first change in physical contact tell a policy when to retry, before the whole task fails?",
  "2612.13884": "Could a planner adjust the coarse motion after a failed approach while keeping the policy’s fine control intact?"
};
const defaults = [[1,0],[2,1],[0,2],[2,2]];
const sessionKey = "hirely-demo.v1.selection";
const draftPrefix = "hirely-demo.v1.draft.";
const memory = new Map();
function read(key) {
  if (memory.has(key)) return memory.get(key);
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function store(key, value) {
  memory.set(key, value);
  try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
}
function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}
function sourceLink(label, url) {
  const link = element("a", label + " ↗");
  link.href = url;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}
function validIndex(i, list) { return Number.isInteger(i) && i >= 0 && i < list.length; }
const saved = read(sessionKey);
const state = { role: 0, paper: 1, fact: 0 };
if (saved && validIndex(saved.role, roles) && validIndex(saved.paper, papers) && validIndex(saved.fact, evidence)) {
  Object.assign(state, {role:saved.role, paper:saved.paper, fact:saved.fact});
}

function draftKey() {
  return draftPrefix + [roles[state.role].url, papers[state.paper].url, evidence[state.fact].id].join("|");
}
function currentDraft() {
  const d = read(draftKey());
  return d && typeof d.subject === "string" && typeof d.body === "string" ? d : null;
}
function updateSources() {
  const role = roles[state.role];
  const paper = papers[state.paper];
  const detail = byId("post-detail");
  const links = element("div", "", "sources");
  links.append(sourceLink(role.platform + " post", role.url));
  if (role.linkedin) links.append(sourceLink("LinkedIn post", role.linkedin));
  if (role.official) links.append(sourceLink("Employer listing", role.official));
  detail.replaceChildren(element("strong", role.degree), element("p", role.focus + "."),
    element("p", role.note), element("p", "Posted " + role.date + " · " + role.contact, "small"), links);
  byId("paper").value = String(state.paper);
  byId("evidence").value = String(state.fact);
  byId("paper-by").textContent = paper.authors + " · " + paper.date;
  byId("paper-summary").textContent = paper.summary;
  byId("paper-link").href = paper.url;
  byId("quote").textContent = evidence[state.fact].line;
  byId("make").textContent = currentDraft() ? "Open saved draft →" : "Draft an email →";
  byId("editor").hidden = true;
}
function persistDraft() {
  const persistent = store(draftKey(), {subject:byId("subject").value, body:byId("body").value});
  byId("status").textContent = persistent ? "Saved in this browser" : "Available in this tab only";
  byId("make").textContent = "Open saved draft →";
}
function newDraft() {
  const role = roles[state.role];
  const paper = papers[state.paper];
  const question = connections[paper.url.split("/").pop()];
  const phdOnly = role.degree.startsWith("PhD");
  const ask = phdOnly
    ? "I saw that the posting is aimed at current PhD students. Is there a related project where you would consider a master’s student?"
    : "Would this experience be useful for your internship project? I would be happy to share my résumé and compare notes on the experiments.";
  return {
    subject: "Research internship inquiry — " + role.title + " at " + role.org.split(" · ")[0],
    body: ["Hello " + role.contact + ",",
      "I saw your post about the " + role.title + " role in " + role.location.split(",")[0] + ". I’m a master’s student in robotics, and your team’s work on " + role.focus + " caught my attention.",
      evidence[state.fact].line,
      "I was reading “" + paper.title + "” (" + paper.url + "). " + question,
      ask, "Best,\nAvery Park"].join("\n\n")
  };
}
function showDraft(focus) {
  const draft = currentDraft() || newDraft();
  byId("subject").value = draft.subject;
  byId("body").value = draft.body;
  byId("draft-org").textContent = roles[state.role].org;
  byId("editor").hidden = false;
  persistDraft();
  if (focus) { byId("draft-title").focus({preventScroll:true}); byId("editor").scrollIntoView({block:"start"}); }
}
roles.forEach((role, index) => {
  const label = element("label", "", "role");
  const radio = element("input");
  radio.type = "radio"; radio.name = "role"; radio.value = String(index);
  radio.checked = state.role === index;
  const lines = element("span");
  lines.append(element("strong", role.title), element("small", role.org + " · " + role.location));
  label.append(radio, lines);
  byId("roles").append(label);
  radio.addEventListener("change", () => {
    state.role = index;
    [state.paper,state.fact] = defaults[index];
    store(sessionKey,state);
    updateSources();
  });
});
papers.forEach((p,i) => byId("paper").add(new Option(p.title, String(i))));
evidence.forEach((f,i) => byId("evidence").add(new Option(f.title, String(i))));
byId("paper").addEventListener("change", event => {
  state.paper = Number(event.target.value); store(sessionKey,state); updateSources();
});
byId("evidence").addEventListener("change", event => {
  state.fact = Number(event.target.value); store(sessionKey,state); updateSources();
});
byId("make").addEventListener("click", () => showDraft(true));
for (const id of ["subject","body"]) byId(id).addEventListener("input",persistDraft);
function emailText() { return "Subject: " + byId("subject").value + "\n\n" + byId("body").value; }
byId("copy").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(emailText()); byId("status").textContent = "Email copied"; }
  catch { byId("status").textContent = "Select the message to copy, or use Download .txt."; }
});
byId("download").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([emailText()], {type:"text/plain;charset=utf-8"}));
  const link = element("a");
  link.href = url; link.download = "hirely-outreach.txt";
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});
updateSources();
if (currentDraft()) showDraft(false);
