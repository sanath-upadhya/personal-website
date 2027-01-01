// Renders the scrubbed control-plane replay bundle (replay.json) read-only.
// The bundle is exported by the localhost console; nothing here executes
// an agent, and every string is inserted as text, never as HTML.
(function () {
  "use strict";
  var root = document.getElementById("acp-replay");
  if (!root) return;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function secs(ms) {
    if (ms == null) return "—";
    var s = ms / 1000;
    return s >= 60 ? Math.floor(s / 60) + " min " + Math.round(s % 60) + " s"
      : s.toFixed(s < 10 ? 1 : 0) + " s";
  }
  function num(n) { return n == null ? "—" : Number(n).toLocaleString("en-US"); }

  function spanList(run, totalMs) {
    var list = el("ul", "acp-spans");
    (run.spans || []).forEach(function (span) {
      var li = el("li");
      li.append(el("span", null, span.name + " · " + span.status));
      li.append(el("span", "acp-attrs",
        "+" + secs(span.startOffsetMs) + " · " + secs(span.durationMs)));
      var bar = el("span", "acp-bar");
      var fill = document.createElement("i");
      var left = totalMs ? (span.startOffsetMs / totalMs) * 100 : 0;
      var width = totalMs && span.durationMs
        ? Math.max(0.6, (span.durationMs / totalMs) * 100) : 0.6;
      fill.style.left = Math.min(left, 99.4) + "%";
      fill.style.width = Math.min(width, 100 - left) + "%";
      bar.append(fill);
      li.append(bar);
      var attrs = Object.entries(span.attributes || {})
        .map(function (kv) { return kv[0] + "=" + kv[1]; }).join("  ");
      if (attrs) li.append(el("span", "acp-attrs", attrs));
      list.append(li);
    });
    return list;
  }

  function runNode(run, totalMs) {
    var li = el("li", "acp-run");
    var head = el("h3", null, run.displayName + (run.role ? " — " + run.role : ""));
    head.append(el("span", "acp-shape", run.shape));
    head.append(el("span", "acp-state", run.state));
    li.append(head);
    var usage = run.usage || {};
    li.append(el("p", "acp-meta",
      "Started +" + secs(run.startOffsetMs) + " · ran " + secs(run.durationMs)
      + " · " + num(usage.turns) + " turns · " + num(usage.tokens) + " tokens · "
      + num(usage.toolCalls) + " tool calls · grants: "
      + ((run.grants || []).join(", ") || "none")));
    if (run.failureReason) li.append(el("p", "acp-meta", run.failureReason));
    (run.approvals || []).forEach(function (a) {
      var box = el("div", "acp-approval");
      box.append(el("b", null, "Approval: " + a.action + " — " + a.status));
      box.append(el("div", null, a.summary
        + (a.details ? " (" + a.details + ")" : "")
        + " · waited " + secs(a.waitMs)
        + (a.decisionReason ? " · " + a.decisionReason : "")));
      li.append(box);
    });
    if ((run.spans || []).length) li.append(spanList(run, totalMs));
    if ((run.events || []).length) {
      var events = el("ul", "acp-events");
      run.events.forEach(function (e) {
        var item = el("li");
        item.append(el("b", null, e.type));
        item.append(document.createTextNode(
          " · " + e.actor + " · +" + secs(e.offsetMs) + " · "
          + JSON.stringify(e.payload || {})));
        events.append(item);
      });
      li.append(events);
    }
    if ((run.children || []).length) {
      var kids = el("ul", "acp-tree");
      run.children.forEach(function (child) { kids.append(runNode(child, totalMs)); });
      li.append(kids);
    }
    return li;
  }

  fetch("/agent-control-plane/replay.json")
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (bundle) {
      root.replaceChildren();
      if (bundle.sample) {
        var note = el("p", "acp-note");
        note.append(el("b", null, "Sample data. "));
        note.append(document.createTextNode(
          "This replay was generated through the real exporter from a fake "
          + "swarm tree so the page can be checked end to end. It is not a "
          + "real run; a real bundle replaces it after the next live run on "
          + "my Mac, and this note disappears with it."));
        root.append(note);
      } else {
        root.append(el("p", "acp-note",
          "A real run, exported from the console on my Mac and scrubbed "
          + "before publishing: no command, paths, logs, prompts or secrets."));
      }
      var run = bundle.run || {};
      var totals = bundle.totals || {};
      var summary = el("dl", "acp-summary");
      [["Agent", run.displayName + " (" + run.shape + ")"],
       ["Outcome", run.state],
       ["Duration", secs(run.durationMs)],
       ["Tokens (whole tree)", num(totals.tokens)],
       ["Tool calls", num(totals.toolCalls)],
       ["Estimated cost", "$" + Number(totals.estimatedUsd || 0).toFixed(2)
         + " (local model)"]]
        .forEach(function (pair) {
          var div = el("div");
          div.append(el("dt", null, pair[0]));
          div.append(el("dd", null, pair[1]));
          summary.append(div);
        });
      root.append(summary);
      var tree = el("ul", "acp-tree");
      tree.append(runNode(run, run.durationMs || 0));
      root.append(tree);
      if ((bundle.artifacts || []).length) {
        root.append(el("p", "acp-meta", "Artifacts: " + bundle.artifacts
          .map(function (a) { return a.artifact + " (owned by " + a.ownerRef + ")"; })
          .join(", ")));
      }
    })
    .catch(function () {
      root.replaceChildren(el("p", "acp-note",
        "The replay bundle could not be loaded. The architecture write-up "
        + "below still describes how the control plane works."));
    });
})();
